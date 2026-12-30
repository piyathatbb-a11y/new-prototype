// Re-register the six hand-painted key drawings per actor to a foot or chest pivot.
// Assets share a 224 x 176 frame with root at 112,160. Each drawing uses a uniform zoom.
const sharp=require('sharp'),fs=require('node:fs'),crypto=require('node:crypto')
const out='art/motion/', checks=[], files={}
const roots={
 Kael:[[270,448],[764,448],[1275,448],[271,951],[772,951],[1276,951]],
 Thorn:[[254,416],[752,416],[1240,416],[230,865],[762,862],[1270,866]],
 Wisp:[[248,430],[732,430],[1208,430],[225,908],[723,908],[1169,936]],
 Atlas:[[273,427],[769,427],[1283,427],[259,939],[795,939],[1304,939]]
}
const scale={Kael:.303,Thorn:.295,Wisp:.323,Atlas:.341}
const pieces=[]
function file(name){
 const p=out+name+'-source.png'
 files[p]=crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex')
 return sharp(p)
}
async function heroes(){
 for(const [row,id] of Object.keys(roots).entries()){
  const {data,info:{width,height}}=await file(id).removeAlpha().raw().toBuffer({resolveWithObject:true})
  if(width!==1536||height!==1024)throw Error('check actor registration')
  for(let i=0;i<6;i++){
   const left=i%3*512,top=i<3?0:500
   const pixels=Buffer.alloc(512*524*4)
   let count=0,spill=0
   for(let y=top;y<(top?1024:500);y++)for(let x=left;x<left+512;x++){
    const j=(y*width+x)*3, r=data[j],g=data[j+1],b=data[j+2]
    if(id==='Wisp'?g-Math.max(r,b)>50:Math.min(r,b)-g>86)continue
    if(id==='Wisp'?g>155&&g>r*1.4&&g>b*1.4:r>163&&b>160&&g<90)continue
    const pos=((y-top)*512+x-left)*4
    pixels[pos]=r;pixels[pos+1]=g;pixels[pos+2]=b;pixels[pos+3]=255;count++
    if(x===left||x===left+511||y===top||y===(top?1023:499))spill++
   }
   const w=Math.round(512*scale[id])
   const small=await sharp(pixels,{raw:{width:512,height:524,channels:4}}).resize({width:w}).raw().toBuffer({resolveWithObject:true})
   const [cx,cy]=roots[id][i]
   const dx=112-Math.round((cx-left)*w/512),dy=160-Math.round((cy-top)*w/512)
   const frame=Buffer.alloc(224*176*4)
   let clipped=0
   for(let j=0;j<small.data.length;j+=4){
    if(small.data[j+3]<134)continue
    const x=dx+(j/4)%w,y=dy+Math.floor(j/4/w)
    if(x<0||x>=224||y<0||y>=176){clipped++;continue}
    const dest=(y*224+x)*4
    small.data.copy(frame,dest,j,j+3)
    frame[dest+3]=255
   }
   checks.push({id,i,count,spill,clipped})
   pieces.push({input:await sharp(frame,{raw:{width:224,height:176,channels:4}}).png().toBuffer(),left:224*i,top:176*row})
  }
  for(const i of [0,1]){
   const raw=await sharp(out+id+'/clean/frame_00'+i+'.png').trim({threshold:0}).png().toBuffer({resolveWithObject:true})
   pieces.push({input:raw.data,left:224*(6+i)+112-Math.round(raw.info.width/2),top:176*row+160-raw.info.height})
  }
 }
 await sharp({create:{width:224*8,height:176*4,channels:4,background:'#0000'}}).composite(pieces).png({palette:true,colors:256,dither:0}).toFile('public/poses.png')
 await sharp('public/poses.png').flatten({background:'#57858a'}).resize(1090).png().toFile(out+'review.png')
}
async function magic(){
 const fx=[]
 for(const [row,id] of ['blade','nova','sigils'].entries()){
  for(let i=0;i<4;i++){
   const split=id==='sigils'?566:620
   const left=i%2*627,top=i<2?0:split
   const width=627,height=top?1254-split:split
   // Un-premultiply black-matte light so particles also work over a darkened stage.
   const {data,info}=await file(id).extract({left,top,width,height}).resize(192,192,{fit:'contain',background:'#000'}).ensureAlpha().raw().toBuffer({resolveWithObject:true})
   for(let j=0;j<data.length;j+=4){
    const a=Math.max(data[j],data[j+1],data[j+2])
    data[j+3]=a<10?0:a
    if(a>0)for(let c=0;c<3;c++)data[j+c]=Math.min(255,Math.round(data[j+c]*255/a))
   }
   fx.push({input:await sharp(data,{raw:info}).png().toBuffer(),left:i*192,top:row*192})
  }
 }
 await sharp({create:{width:768,height:576,channels:4,background:'#0000'}}).composite(fx).png({palette:true,colors:256,dither:0}).toFile('public/magic.png')
}
;(async()=>{
 await heroes();await magic()
 fs.writeFileSync(out+'pack.json',JSON.stringify({art_source:'host_image',route:'Codex image_gen',requested:'host default',model:null,estimateUsd:null,files,checks},null,2))
 console.log('grid edge contact or clipping:',checks.filter(c=>c.spill||c.clipped))
})()

