import { test } from 'node:test';
import assert from 'node:assert/strict';
import { selectOffers } from '../server/deals.js';
test('Solo ofertas activas en EUR, ordenadas por descuento',()=>{
  const game={type:0,id:1,name:'Test',currency:'EUR',final_price:250,original_price:500,discount_percent:50};
  const items=[game,{...game,currency:'USD'},{...game,discount_expiration:1},{...game,type:1},
    {...game,id:2,final_price:100,discount_percent:80}];
  assert.deepEqual(selectOffers({specials:{items}}).map(g=>g.id),[2,1]);
  assert.deepEqual(selectOffers({}),[]);
});

test('Las portadas se limitan a juegos activos y se reutilizan',async t=>{
  const {cover}=await import('../server/deals.js');
  const app={type:0,id:20,name:'Game',currency:'EUR',final_price:250,original_price:500,discount_percent:50,header_image:'https://example.org/blocked'};
  const calls=[];
  t.mock.method(globalThis,'fetch',async url=>{
    calls.push(url);
    if(url.includes('featuredcategories'))return Response.json({specials:{items:[app]}});
    return new Response('abc',{headers:{'content-type':'image/jpeg'}});
  });
  const reply={code(n){this.status=n;return this},header(){return this},type(){return this},send(v){return v}};
  await cover({params:{id:'999'}},reply);
  assert.equal(reply.status,404);
  for(let i=0;i<2;i++)assert.equal((await cover({params:{id:'20'}},reply)).toString(),'abc');
  assert.equal(calls.length,2);
  assert.match(calls[1],/^https:\/\/shared\.fastly\.steamstatic\.com\//);
});
