import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {chromium} from 'playwright';
import {start} from '../server.mjs';
let browser, demo;
before(async()=>{
  const executablePath = process.env.CHROMIUM_PATH;
  browser = await chromium.launch({executablePath,headless:true});
  console.log('Chromium '+browser.version());
  demo = await start({forceHidden:process.env.WITHOUT_EXPOSE==='1'});
});
after(async()=>{ await browser?.close(); await demo?.close(); });
const selector=(key)=>'[data-testid="'+key+'"]';
async function item(page,key,value){
  await page.waitForFunction(([sel,value])=>document.querySelector(sel)?.textContent===value,[selector(key),value],{timeout:5000});
}
test('real 200, identical body + wire count; without exposure browser count is null; exposed yields five pages',async()=>{
  const p = await browser.newPage();
  try{
    const responses = [];
    p.on('response', r=>{if(r.url().startsWith(demo.apiOrigin+'/orders')) responses.push(r);});
    await p.goto(demo.uiOrigin);
    await item(p,'http','200'); await item(p,'browser-count','null'); await item(p,'total-pages','Unknown');
    assert(await p.getByRole('button',{name:'Next',exact:true}).isDisabled());
    await p.getByRole('button',{name:/Header exposed/}).click();
    await item(p,'browser-count','23'); await item(p,'total-pages','5');
    assert.equal(responses.length,2);
    const [hidden,shown] = responses;
    assert.equal(hidden.status(),200);
    assert.equal(shown.status(),200);
    assert.deepEqual(await hidden.json(),await shown.json());
    const a=await hidden.allHeaders(), b=await shown.allHeaders();
    assert.equal(a['x-total-count'],'23');
    assert.equal(b['x-total-count'],'23');
    assert.equal(a['access-control-allow-origin'],demo.uiOrigin);
    assert.equal(b['access-control-allow-origin'],demo.uiOrigin);
    assert.equal(a['access-control-expose-headers'],undefined);
    assert.equal(b['access-control-expose-headers'],'X-Total-Count');
    const withoutGenerated = (headers) => Object.fromEntries(Object.entries(headers).filter(([k])=>!['date','access-control-expose-headers'].includes(k)));
    assert.deepEqual(withoutGenerated(a),withoutGenerated(b));
  } finally {await p.close();}
});
test('real exposed UI reaches the partial last page and resets on switching mode',async()=>{
  const p=await browser.newPage();
  try{
    await p.goto(demo.uiOrigin); await item(p,'browser-count','null');
    await p.getByRole('button',{name:/Header exposed/}).click();
    for(let i=1;i<=4;i++){
      await item(p,'position','Page '+i+' of 5');
      await p.getByRole('button',{name:'Next',exact:true}).click();
    }
    await item(p,'position','Page 5 of 5');
    assert(await p.getByRole('button',{name:'Next',exact:true}).isDisabled());
    assert.equal(await p.locator('tbody tr').count(),3);
    await p.getByRole('button',{name:/Header not exposed/}).click(); await item(p,'browser-count','null');
    await item(p,'position','Page 1');
    assert.equal(await p.locator('tbody tr').count(),5);
  } finally {await p.close();}
});
test('portable file has simulation label, no HTTP requests or errors, and fits 340px',async()=>{
  const p=await browser.newPage({viewport:{width:340,height:800}});
  const requests=[], errors=[];
  p.on('request', r=>{if(/^https?:/.test(r.url())) requests.push(r.url());});
  p.on('pageerror', e=>errors.push(String(e)));
  try {
    await p.goto(pathToFileURL(resolve('dist/Pagination-Header-Check.html')).href);
    assert(await p.getByText('Offline simulation').isVisible());
    await item(p,'total-pages','Unknown');
    await p.getByRole('button',{name:/Header exposed/}).click();
    await item(p,'total-pages','5');
    assert(await p.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(requests,[]); assert.deepEqual(errors,[]);
  } finally {await p.close();}
});
