import {build} from 'esbuild';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const dir='app/src/main/assets/';
const text=f=>readFileSync(dir+f,'utf8');
const css=text('style.css').replace(/url\('(.+?)'\)/g,(_,file)=>{
 const type=file.endsWith('.webp')?'image/webp':file.endsWith('.png')?'image/png':'font/woff2';
 return 'url(data:'+type+';base64,'+readFileSync(dir+file).toString('base64')+')';
});
const js=(await build({entryPoints:[dir+'app.js'],bundle:true,format:'iife',minify:true,write:false})).outputFiles[0].text;
const html=text('index.html')
 .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
 .replace('<script type="module" src="app.js"></script>',()=>'<script>'+js+'</script>');
mkdirSync('build',{recursive:true});
writeFileSync('build/Arcadaily.html',html);
