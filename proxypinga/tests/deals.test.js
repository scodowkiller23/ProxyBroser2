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
