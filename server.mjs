import http from 'node:http';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import {fixture, total, HEADER} from './src/data.ts';
const host = '127.0.0.1';
const makeOrigin = (server) => 'http://'+host+':'+server.address().port;
const listen = (server, port) => new Promise((resolve,reject) => {
  server.once('error',reject); server.listen(port,host,resolve);
});
export async function start({uiPort=0,apiPort=0,forceHidden=false}={}) {
  const html = await readFile(new URL('./dist/Pagination-Header-Check.html',import.meta.url),'utf8');
  let uiOrigin, apiOrigin;
  const ui = http.createServer((req,res)=>{
    if (req.method!=='GET'||req.url!=='/') {res.writeHead(404).end();return;}
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'})
       .end(html.replace('data-api=""','data-api="'+apiOrigin+'"'));
  });
  const api = http.createServer((req,res)=>{
    const url = new URL(req.url,'http://127.0.0.1');
    const page = Number(url.searchParams.get('page'));
    const mode = url.searchParams.get('mode');
    if (req.method!=='GET'||url.pathname!=='/orders'||!Number.isInteger(page)||page<1||!['hidden','exposed'].includes(mode)) {res.writeHead(404).end();return;}
    const headers={'Content-Type':'application/json','Cache-Control':'no-store',Vary:'Origin',[HEADER]:String(total)};
    if (req.headers.origin===uiOrigin) headers['Access-Control-Allow-Origin']=uiOrigin;
    if (mode==='exposed'&&!forceHidden) headers['Access-Control-Expose-Headers']=HEADER;
    res.writeHead(200,headers).end(JSON.stringify(fixture(page)));
  });
  try {
    await listen(api,apiPort); apiOrigin = makeOrigin(api);
    await listen(ui,uiPort); uiOrigin = makeOrigin(ui);
  } catch(error) {
    api.close(); ui.close(); throw error;
  }
  return {uiOrigin,apiOrigin,close:()=>Promise.all([ui,api].map(s=>new Promise(r=>s.close(r))))};
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const demo = await start();
  console.log('Open the live lab at '+demo.uiOrigin);
  console.log('Local fixture API: '+demo.apiOrigin);
}
