import {build} from 'esbuild';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
const response = await build({entryPoints:['src/app.tsx'],bundle:true,write:false,minify:true,legalComments:'inline',define:{'process.env.NODE_ENV':'"production"'}});
const js = response.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const css = await readFile('src/style.css','utf8');
await mkdir('dist',{recursive:true});
await writeFile('dist/Pagination-Header-Check.html','<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Pagination Header Check</title><style>'+css+'</style><body data-api=""><div id="root"></div><script>'+js+'</script></body></html>');
