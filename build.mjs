// Produce one offline HTML without CDNs or installed dependencies.
import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
const read=file=>readFileSync('public/'+file,'utf8')
const images={}
for(const f of readdirSync('public').filter(f=>f.endsWith('.png')&&f!=='terrain.png')){
  images[f.slice(0,-4)]='data:image/png;base64,'+readFileSync('public/'+f).toString('base64')
}
const css=read('game.css').replace(/url\('([\w]+)\.png'\)/g,(_,id)=>'var(--'+id+')')
function bundle(f,names){
  const code=read(f+'.mjs').replace(/^export /gm,'')
  return 'const {'+names+'}=(()=>{\n'+code+'\nreturn {'+names+'}})();'
}
const main=read('main.mjs').replace(/^import \{(.+)\} from '\.\/(.+)\.mjs'$/gm,(_,names,f)=>bundle(f,names))
const data='window.mapData='+read('map.json')+';window.gameFiles='+JSON.stringify(images)+';'+`
for(const id of ["frontier","grove"]){
  const binary=atob(window.gameFiles[id].split(",")[1])
  const raw=new Uint8Array(binary.length)
  for(let i=0;i<raw.length;i++)raw[i]=binary.charCodeAt(i)
  const url=URL.createObjectURL(new Blob([raw],{type:"image/png"}))
  window.gameFiles[id]=url
  document.documentElement.style.setProperty("--"+id,"url("+url+")")
}`
const html=read('index.html').replace('href="Kael.png"','href="'+images.Kael+'"')
  .replace('</head>','<!-- Agent Sprite Forge map-runtime.mjs\n'+read('Forge-LICENSE.txt')+'-->\n</head>')
  .replace('<link rel="stylesheet" href="game.css">',()=>'<style>'+css+'</style>')
  .replace('<script type="module" src="main.mjs"></script>',()=>'<script>(async()=>{"use strict";'+data+'\n'+main+'\n})()</script>')
writeFileSync('Unit-Hunter.html',html)
console.log('Unit-Hunter.html',Buffer.byteLength(html),'bytes')
const demo=read('motion.html')
  .replace('<link rel="stylesheet" href="game.css">',()=>'<style>'+css+'</style>')
  .replace('href="/"','href="Unit-Hunter.html"')
  .replace("import {createStage} from './stage.mjs'",()=>data+'\n'+bundle('stage','createStage'))
  .replace("k=>k+'.png'","k=>window.gameFiles[k]")
writeFileSync('Motion-Preview.html',demo)

