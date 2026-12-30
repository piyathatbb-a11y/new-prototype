const chromium=require('./browser.cjs')
const sharp=require('sharp')
const assert=require('node:assert/strict')
const url=process.argv[2]||'http://127.0.0.1:4180/motion.html'
async function main(){
 const browser=await chromium.launch()
 const errors=[]
 try{
 const page=await browser.newPage({viewport:{width:1140,height:920}})
 page.on('pageerror',error=>errors.push(error.message))
 await page.clock.install({time:new Date('2026-01-05T00:00:00Z')})
 await page.clock.pauseAt(new Date('2026-01-05T00:00:01Z'))
 await page.goto(url)
 const wait=n=>page.clock.runFor(n)
 const area=page.locator('#land')
 const frame=async name=>{
   const img=sharp(await area.screenshot({timeout:3500})).resize(640,360)
   if(name)await img.clone().toFile('art/motion/'+name+'.png')
   return img.png().toBuffer()
 }
 const grid=async (files,name,ncol,width)=>{
    const height=width*9/16
    const stack=await Promise.all(files.map(async(buf,i)=>({left:(i%ncol)*width,top:Math.floor(i/ncol)*height,input:await sharp(buf).resize(width).png().toBuffer()})))
    await sharp({create:{width:width*ncol,height:height*Math.ceil(files.length/ncol),channels:3,background:'#001'}}).composite(stack).png().toFile('art/motion/'+name+'.png')
 }
 const idle=[],shots=[]
 await wait(500)
 for(const k of ['Thorn','Wisp','Atlas']){
   await page.selectOption('select',k)
   const seen=new Set()
   for(const n of [160,280,610,870,1030]){
     await wait(n)
     const frame=await page.evaluate(()=>document.querySelector('canvas').toDataURL())
     seen.add(frame)
     idle.push(await sharp(Buffer.from(frame.split(',')[1],'base64')).extract({left:410,top:100,width:176,height:192}).flatten({background:'#426078'}).resize(224,126,{fit:'contain',background:'#426078'}).png().toBuffer())
   }
   assert(seen.size>=4,k+' has too little movement')
 }
 await grid(idle,'actors',5,224)
 for(const [i,t] of [266,447,338,690,406].entries()){
   await page.locator('nav button').nth(i).evaluate(e=>e.click())
   await wait(603);shots.push(await frame())
   await wait(157+t+128);shots.push(await frame('skill'+i))
   await wait(225);shots.push(await frame())
   await wait(890)
   assert.equal(await page.locator('.hit-text').count(),0)
 }
 await grid(shots,'timeline',3,352)
 assert.deepEqual(errors,[])
 console.log('Motion checks passed')
 }finally{await browser.close()}
}
main()
