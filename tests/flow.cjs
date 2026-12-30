const chromium=require('./browser.cjs')
const {strict:assert}=require('node:assert')
const address=process.argv[2]||'http://127.0.0.1:4180'
async function story(browser,route){
 const p=await browser.newPage({viewport:route?{width:390,height:844}:{width:1280,height:720},hasTouch:!!route})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e)})
 p.setDefaultTimeout(6500)
 const click=async k=>{const el=p.locator('[data-do="'+k+'"]').first();if(route){await el.tap();await p.waitForTimeout(90)}else await el.click()}
 const screen=()=>p.locator('#game').getAttribute('data-screen')
 const until=type=>p.waitForSelector('#game[data-screen="'+type+'"]')
 const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('uh2.story')))
 try{
 await p.goto(address)
 await click('help');await click('close');await click('options');if(route)await click('motion');await click('close')
 await click('story');await click('close')
 await click('go:0');await until('fight')
 for(let turn=0;turn<25;turn++){
  let state=await screen()
  if(state==='result')break
  if(state==='reward'){
    await click('perk:0'); await until('map')
    const next=await saved()
    await click('go:'+(next.route?0:route))
    await until('fight')
    continue
  }
  assert.equal(state,'fight')
  const run=await saved()
  const k=turn===0?2:run.gauge===100?3:run.energy>=2?1:0
  await click('skill:'+k)
  const {q}=await saved()
  if(turn===0){
    await p.reload();await click('story');await until('quiz')
    const wrong=q.choices.findIndex(x=>x!==q.answer)
    await click('ans:'+wrong)
    assert((await p.locator('.wrong').innerText()).includes(q.answer))
    await click('resume')
  }else if(q.choices)await click('ans:'+q.choices.indexOf(q.answer))
  else {await p.locator('input').fill(q.answer.includes('.')?q.answer:q.answer+'.0');await click('submit')}
  if(turn!==0)await time(p,route)
  await p.waitForFunction(()=>['timing','reward','result'].includes(document.querySelector('#game').dataset.screen))
  if(await screen()==='timing')await time(p,route)
  await p.waitForFunction(()=>['fight','reward','result'].includes(document.querySelector('#game').dataset.screen))
 }
 await until('result')
 assert.match(await p.locator('h1').innerText(),/ฟื้นคืน/)
 assert.equal(await saved(),null)
 assert.equal(errors.length,0)
 await click('review');await click('close');await click('home')
 console.log('won story route',route,await p.evaluate(()=>localStorage.getItem('uh2.profile')))
 }catch(err){
   console.error('story',route,await screen(),await p.locator('body').innerText(),await saved())
   await p.screenshot({path:'art/error'+route+'.png'})
   throw err
 }finally{await p.close()}
}
async function time(p,touch){
 await p.waitForFunction(()=>{
   const n=document.querySelector('#needle')
   return n&&parseFloat(n.style.left)>parseFloat(n.parentElement.style.getPropertyValue('--pos'))-3
 },null,{timeout:3000})
 if(touch)await p.touchscreen.tap(195,350)
 else await p.keyboard.press('Space')
}
async function lose(browser){
 const p=await browser.newPage()
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e)})
 const btn=k=>p.locator('[data-do="'+k+'"]').first()
 await p.goto(address);await btn('infinite').click()
 for(let i=0;i<10;i++){
   await p.waitForFunction(()=>['fight','result','reward'].includes(document.querySelector('#game').dataset.screen))
   if(await p.locator('h1').count())break
   if(await btn('perk:0').count())await btn('perk:0').click()
   await btn('skill:0').click();await btn('ans:0').click()
   if(await btn('resume').count())await btn('resume').click()
   else {await p.waitForTimeout(500);await p.keyboard.press('Space')}
   await p.waitForSelector('#needle',{timeout:3000}).catch(()=>{})
   await p.waitForTimeout(500);await p.keyboard.press('Space')
 }
 await p.locator('#post input').fill('Tester')
 await btn('submit').click();await p.waitForSelector('#post',{state:'detached',timeout:4000})
 await btn('board').click();await p.waitForSelector('td')
 assert.match(await p.locator('dialog').innerText(),/Tester/)
 console.log('infinite server score recorded')
 assert.equal(errors.length,0)
 await p.close()
}
;(async()=>{
 const browser=await chromium.launch()
 try{
 const results=await Promise.allSettled([story(browser,0),story(browser,1),...(address.startsWith('file:')?[]:[lose(browser)])])
 for(const r of results)if(r.status==='rejected'){console.error(r.reason);process.exitCode=1}
 }finally{await browser.close()}
})()
