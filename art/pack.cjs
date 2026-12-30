// Convert approved Forge cutouts to deterministic, anchored pixel textures.
const sharp = require('sharp')
const fs = require('node:fs')
const assets=[]
async function pack(){
  await sharp('public/grove.png').resize(640,360).png().toFile('public/terrain.png')
  for(const [key,h] of Object.entries({Kael:96,KaelStrike:77,KaelStride:96,Wisp:76,Atlas:128,Thorn:73})){
    const master=JSON.parse(fs.readFileSync('art/'+key+'/master.json'))
    const [left,top,x,y]=master.framing.subject_bbox
    const path='public/'+key+'.png'
    const {data,info}=await sharp('art/'+key+'/master_rgba.png').extract({left,top,width:x-left,height:y-top}).resize({height:h}).ensureAlpha().raw().toBuffer({resolveWithObject:true})
    for(let i=3;i<data.length;i+=4) data[i]=data[i]>=128?255:0
    await sharp(data,{raw:info}).png({palette:true,colours:96,dither:0}).toFile(path)
    assets.push({key,w:info.width,h,warnings:master.warnings})
  }
  fs.writeFileSync('art/actors.json',JSON.stringify(assets,null,2))
}
pack()
