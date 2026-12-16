import {createRequire} from 'node:module';
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
const input = f=>fs.readFileSync(f,'utf8');
const inline = f=>'data:image/'+(f.endsWith('.png')?'png':'jpeg')+';base64,'+fs.readFileSync(f).toString('base64');
const pictures = {};

const mark = '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256"><circle cx="128" cy="128" r="122" fill="#183a47"/><path fill="#db9658" d="M54 140Q107 78 173 117L207 83L199 133L210 175L169 147Q101 188 54 140Z"/><path d="M52 178Q91 159 129 178T206 178M51 81Q115 26 179 76" stroke="#f9ead1" stroke-width="8" fill="none"/><circle cx="83" cy="132" r="6" fill="#183a47"/></svg>';
pictures.scut='data:image/svg+xml;base64,'+Buffer.from(mark).toString('base64');
if(fs.existsSync('gallery'))for(const f of fs.readdirSync('gallery')){
  if(/^[0-5](-[0-9]+)?\.jpg$/.test(f))pictures[path.parse(f).name]=inline('gallery/'+f);
}
const res=await build({entryPoints:['game.js'],bundle:true,write:false,platform:'browser',format:'iife',target:'es2020',minify:true,legalComments:'inline'});
const page=input('page.html').replace('/*STYLE*/',()=>input('style.css')).replace('#SCHOOL_LOGO#',pictures.scut).replace('/*GAME*/',()=> '/*\n'+input('LICENSE')+'\n\n'+input(path.resolve(path.dirname(createRequire(import.meta.url).resolve('three')),'../LICENSE'))+'\n*/\nconst photos='+JSON.stringify(pictures)+';\n'+res.outputFiles[0].text.replaceAll('</script','<\\/script'));
const out='index.html';fs.writeFileSync(out,page);
console.log('Built '+out+' '+(Buffer.byteLength(page)/1048576).toFixed(2)+' MiB');
