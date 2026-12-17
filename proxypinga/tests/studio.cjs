// Con vite preview en localhost:4215 y playwright-core disponible.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
(async()=>{
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'});
  try {
    for(const width of [1280,390]) {
      const page = await browser.newPage({viewport:{width,height:820},reducedMotion:width===390?'reduce':'no-preference'});
      page.setDefaultTimeout(4000);
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('**/*',route=>{
        const url=new URL(route.request().url());
        if(url.hostname!=='localhost')return route.abort();
        if(url.pathname.startsWith('/api/'))return route.fulfill({json:{user:{username:'demo',display:'Demo'},rules:[],messages:[],commands:[],games:[]}});
        return route.continue();
      });
      await page.addInitScript(()=>{
        const original=AudioContext.prototype.createOscillator;
        window.tones=0;
        AudioContext.prototype.createOscillator=function(){window.tones++;return original.call(this)};
      });
      const click=name=>page.getByRole('button',{name,exact:true}).click();
      await page.goto('http://localhost:4215');
      await click('Pinga Studio');
      const panel=page.locator('.pp-studio');
      assert(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth));
      await page.waitForTimeout(360);
      if(process.env.SHOTS)await page.screenshot({path:'/tmp/mix'+width+'.png'});
      assert.equal(await page.evaluate(()=>window.tones),0);
      await click('Vaciar');await click('Sol 1');
      await click('▶ Reproducir');
      await click('Cerrar estudio');
      const count=await page.evaluate(()=>window.tones);
      await page.waitForFunction(n=>window.tones>n,count);
      await click('Pinga Studio');await click('Ⅱ Pausar');
      await page.reload();await click('Pinga Studio');
      assert.equal(await page.locator('.studio-grid [aria-pressed=true]').count(),1);
      await click('Memoria');await click('Jugar');
      const lit=page.locator('.studio-pads [data-lit=true]');
      const note=await lit.innerText();
      await click(note);
      await page.getByText('Récord 1').waitFor();
      await click('Cerrar estudio');await click('Pinga Studio');
      await page.getByText('Repite la secuencia de luces').waitFor();
      assert.deepEqual(errors,[]);
      console.log(width,'OK');
      await page.close();
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
