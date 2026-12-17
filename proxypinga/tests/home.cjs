// Con vite preview en localhost:4216 y playwright-core disponible.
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
        if(url.pathname.startsWith('/api/'))return route.fulfill({json:{user:{username:'demo',display:'Demo'},rules:[],messages:[],commands:[],games:[],deals:[{id:1,name:"Demo",off:70,price:250}]}});
        return route.continue();
      });
      await page.goto('http://localhost:4216');
      const click=name=>page.getByRole('button',{name}).first().click();
      await page.locator('.hub-2').waitFor();
      await page.waitForTimeout(1100);
      if(process.env.SHOTS)await page.screenshot({path:'/tmp/home'+width+'.png'});
      await click('Pantalla completa');
      await page.locator('.tabbar').waitFor({state:'hidden'});
      await click('Salir de pantalla completa');
      await page.locator('.tabbar').waitFor({state:'visible'});
      await page.keyboard.press('F11');
      await page.locator('.sidebar').waitFor({state:'hidden'});
      await page.keyboard.press('F11');
      await page.locator('.sidebar').waitFor({state:'visible'});
      await click('Mascota');await click('Dar de comer');
      await page.getByText('Nivel 1 · 5 XP').waitFor();
      await page.reload();await click('Mascota');await page.getByText('¡Hasta mañana!').waitFor();
      await click('Jugar');await click('Parejas');
      const tiles=page.locator('.hub-board button');
      assert.equal(await tiles.count(),16);
      await tiles.first().click();
      assert.notEqual(await tiles.first().innerText(),'?');
      await click('Volver');await click('Apagón');
      await tiles.first().click();
      await page.getByText(/1 toques/).waitFor();
      await click('Volver');await click('Caza estelar');await click('Empezar');
      await click('⭐');await page.getByText(/1 estrellas/).waitFor();
      await page.locator('.hub-close').click();await click('Ofertas de Steam');
      await page.getByText(/2,50/).waitFor();await page.locator('.hub-close').click();
      await click('JuegoDiario301');
      await page.locator('[name=link]').fill('https://example.org/');
      await click('Guardar y abrir');
      await page.locator('.addr input').evaluate(e=>{if(e.value!=='https://example.org/')throw Error(e.value)});
      assert.deepEqual(errors,[]);
      console.log(width,'OK');
      await page.close();
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
