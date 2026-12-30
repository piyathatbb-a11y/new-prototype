const chromium=require('./browser.cjs')
const sharp=require('sharp')
async function main(){
 const browser=await chromium.launch({headless:true})
 try{
 for(const [width,height] of [[1366,768],[390,844],[844,390],[800,1024]]){
  const p=await browser.newPage({viewport:{width,height}})
  p.on('pageerror',e=>console.error(e))
  p.on('console',m=>{if(m.type()==='error')console.log(m.text())})
  p.setDefaultTimeout(3500)
  await p.goto(process.argv[2]||'http://127.0.0.1:4180')
  const click=k=>p.locator('[data-do="'+k+'"]').first().click()
  async function shot(label){
   await p.waitForTimeout(400)
   const art=await p.locator('#art').evaluate(e=>getComputedStyle(e).backgroundImage)
   if(!art.includes('url('))throw Error('Missing background '+label)
   await sharp(await p.screenshot()).resize(Math.min(940,width)).png().toFile('art/'+label+width+'.png')
  }
  await shot('menu')
  await click('story'); await click('close');await shot('walk')
  await click('go:0');await p.waitForSelector('[data-do="skill:0"]');await shot('fight')
  await click('skill:1');await shot('question')
  await p.close()
 }
 }finally{await browser.close()}
}
main()
