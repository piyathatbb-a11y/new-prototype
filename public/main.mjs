import {units,prefixes,skills,perks,newRun,encounter,intent,cast,answer,strike,defend,reward,grade} from './battle.mjs'
import {icon,logo} from './design.mjs'
import {createStage} from './stage.mjs'
import {createMapRuntime,createActor,stepActor,findPath} from './map-runtime.mjs'

const $=sel=>document.querySelector(sel)
const game=$('#game'), ui=$('#ui'), actors=$('#actors'), tools=$('#tools'), modal=$('#dialog')
const bundle=window.mapData||await fetch('./map.json').then(r=>r.json())
const world=createMapRuntime(bundle)
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem('uh2.'+k))??d}catch{return d}}
function save(k,v){try{localStorage.setItem('uh2.'+k,JSON.stringify(v))}catch{toast('เบราว์เซอร์นี้ไม่อนุญาตให้บันทึกในเครื่อง')}}
const options=read('settings',{sound:true,calm:matchMedia('(prefers-reduced-motion: reduce)').matches})
const profile=read('profile',{clears:0,shards:0,best:0,record:units.map(()=>[0,0])})
let s,walker,token,events=[],session=0,gate=null,screen,toastId,modalPage='',audio
let keys=new Set()
const imageURL=k=>window.gameFiles?.[k]||k+'.png'
const escapeText=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const pct=(n,d)=>d?Math.round(n/d*100):0
const stage=createStage(actors,imageURL,options,tone)
function tone(kind='click'){
  if(!options.sound||!window.AudioContext)return
  try{
    audio??=new AudioContext()
    if(audio.state==='suspended')audio.resume()
    if(['swipe','rush','ward','charge','crash','hit','parry'].includes(kind)){
      const [from,to,length,volume]={
        swipe:[550,6300,.24,.16],rush:[250,2300,.35,.21],
        ward:[730,3400,.39,.085],charge:[140,4600,.64,.18],
        crash:[1500,62,.5,.32],hit:[3100,115,.29,.25],parry:[7000,1310,.21,.12]
      }[kind]
      const a=audio.currentTime,noise=audio.createBufferSource(),filter=audio.createBiquadFilter(),env=audio.createGain()
      noise.buffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*length),audio.sampleRate)
      const raw=noise.buffer.getChannelData(0)
      for(let i=0;i<raw.length;i++)raw[i]=2*Math.random()-1
      filter.type='bandpass';filter.Q.value=.82
      filter.frequency.setValueAtTime(from,a)
      filter.frequency.exponentialRampToValueAtTime(to,a+length)
      env.gain.setValueAtTime(.0001,a)
      env.gain.linearRampToValueAtTime(volume,a+(from>to?.006:length*.55))
      env.gain.exponentialRampToValueAtTime(.0001,a+length)
      noise.connect(filter).connect(env).connect(audio.destination);noise.start()
      if(!['hit','parry','crash'].includes(kind))return
    }
    const [freq,end,t,type]=({crash:[126,27,.42,'sine'],click:[520,740,.065,'sine'],hit:[155,35,.19,'triangle'],parry:[1350,490,.21,'sine'],fail:[265,83,.25,'sawtooth'],good:[720,1180,.16,'sine'],warn:[370,180,.17,'square']})[kind]
    const a=audio.currentTime,o=audio.createOscillator(),g=audio.createGain()
    o.type=type;o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(end,a+t)
    g.gain.setValueAtTime(type==='square'||type==='sawtooth'?.035:.13,a)
    g.gain.exponentialRampToValueAtTime(.0001,a+t)
    o.connect(g).connect(audio.destination);o.start();o.stop(a+t)
  }catch{}
}
function toast(t){
  const el=$('#toast');el.textContent=t;el.classList.add('show')
  clearTimeout(toastId);toastId=setTimeout(()=>el.classList.remove('show'),2600)
}
function btn(id,label,ic='',cl='',extra=''){
  return `<button class="${cl}" data-do="${id}" ${extra}>${ic?icon(ic):''}<span>${label}</span></button>`
}
const tool=(id,ic,title)=>btn(id,'',ic,'tool',`aria-label="${title}" title="${title}"`)
function controls(){
  game.classList.toggle('calm',options.calm)
  tools.innerHTML=(screen==='home'?'':tool('exit','home','กลับหน้าหลัก'))+tool('sound',options.sound?'sound':'muted',options.sound?'ปิดเสียง':'เปิดเสียง')+tool('options','settings','ตั้งค่า')
  tools.hidden=!!gate||screen==='action'
}
function scene(name){
  if(['map','result','loading'].includes(name))stage.clear()
  screen=name;game.dataset.screen=name;controls()
}
function showModal(id,title,body){
  keys.clear();modalPage=id
  modal.innerHTML=`<header><h2>${title}</h2>${tool('close','close','ปิด')}</header>${body}`
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
}
function settings(){
  showModal('settings','ตั้งค่า',btn('sound','เสียงเอฟเฟกต์ <b>'+(options.sound?'เปิด':'ปิด')+'</b>','sound','setting')+
    btn('motion','ลดการเคลื่อนไหว <b>'+(options.calm?'เปิด':'ปิด')+'</b>','settings','setting')+
    '<p>ปิดการสั่นของฉากและลดเอฟเฟกต์ด้วยตัวเลือกนี้ จังหวะโจมตีและป้องกันยังคงเดิม</p>'+btn('help','วิธีเล่นและคู่มือ SI','book','wide'))
}
function knowledge(stats=profile.record){
  return '<table><thead><tr><th>ปริมาณฐาน</th><th>หน่วย</th><th>ถูก / ทั้งหมด</th></tr></thead><tbody>'+
    units.map(([u,n,c],i)=>`<tr><td>${u}</td><td>${n} <b>${c}</b></td><td>${stats[i].join(' / ')}</td></tr>`).join('')+'</tbody></table>'
}
function help(){
  showModal('guide','คู่มือนักล่า',`<h3>การเดินทาง</h3><p>แตะทางเดินหรือจุดหมายบนแผนที่ หรือใช้ WASD / ลูกศร เดินเข้าหาหมาป่า เลือกบ่อน้ำหรือหีบ จากนั้นไปที่ประตูผลึก</p>
  <h3>การต่อสู้</h3><p>ดูท่าของศัตรูแล้วเลือกสกิล 1–4 โจทย์ไม่มีเวลาจำกัด ตอบถูกแล้วแตะหรือกด Space เมื่อตัวชี้อยู่ในแถบสีทอง ทำอีกครั้งตอนศัตรูบุกเพื่อปัดป้องและสวนกลับ ถ้าตอบผิด อ่านเฉลยแล้วกดไปต่อ</p>
  <p>ฟันประกายเติมพลัง 1 หน่วย ทลายเกราะใช้ 2 หน่วย โล่รับความเสียหายได้หนึ่งเทิร์น ใช้ติดกันจะเกิดโล่ล้า ให้สลับไปใช้สกิลอื่นหนึ่งครั้งเพื่อฟื้นโล่ ตอบถูกสะสมเกจ 20 เมื่อครบ 100 ใช้ดาบพิพากษาได้</p>
  <h3>โหมดไร้สิ้นสุด</h3><p>ผ่านระลอกละ 100 คะแนน ตอบถูกหนึ่งข้อได้ 10 คะแนน สูงสุด 60 ต่อระลอก เมื่อแพ้จึงบันทึกอันดับ ความเร็วในการคิดไม่มีผลต่อคะแนน</p>
  <h3>หน่วย SI · บันทึกของคุณ</h3>${knowledge()}
  <h3>คำนำหน้าที่พบในเกม</h3><div class="prefixes">${prefixes.map(([k,p,t])=>`<div>${t} <b>${k} · 10<sup>${p}</sup></b></div>`).join('')}</div>
  <p>นำเลขชี้กำลังต้นทางลบปลายทาง เช่น km → cm ได้ 3 − (−2) = 5 ดังนั้น 2.5 km = (2.5 × 100,000) cm = 250,000 cm หน่วยมวลให้เทียบคำนำหน้ากับ g</p>`)
}
function home(){
  session++;gate=null;keys.clear();modal.close();s=null;scene('home')
  stage.mount()
  const resume=read('story',null)
  ui.innerHTML=`<section class="start">
    <div class="brand">${logo}<div class="subtitle">FRACTURED MEASURES</div></div>
    <nav>
      ${btn('story',(resume?'เดินทางต่อ':'เริ่มการผจญภัย')+icon('arrow'),'sword','gold mainbtn')}
      ${btn('infinite','โหมดไร้สิ้นสุด'+icon('arrow'),'infinity','mainbtn')}
      <div class="pair">${btn('board','อันดับ','cup')}${btn('help','คู่มือ SI','book')}</div>
      ${resume?btn('restart','เริ่มเนื้อเรื่องใหม่','','link'):''}
    </nav></section>
    <footer><span>${icon('gem')} ${profile.shards} / 4 ผลึก</span><span>${profile.best?'สถิติสูงสุด '+profile.best:'V 0.2.0'}</span></footer>`
}
function sprite(id,cls=''){return `<img draggable="false" class="sprite ${cls}" src="${imageURL(id)}" alt="">`}
async function api(path,data){
  if(location.protocol==='file:'||window.gameFiles)throw Error('offline')
  const r=await fetch('/api/'+path,{signal:AbortSignal.timeout(4500),...(data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})})
  if(!r.ok)throw Error(r.status)
  return r.json()
}
async function board(local=false){
  showModal('board','อันดับไร้สิ้นสุด','<p>กำลังโหลดอันดับ…</p>')
  let rows=[],active=false
  if(!local)try{rows=await api('top');active=true}catch{}
  if(!modal.open||modalPage!=='board')return
  if(!active)rows=read('scores',[])
  showModal('board','อันดับไร้สิ้นสุด',`<div class="pair">${btn('board','เซิร์ฟเวอร์','',''+(active?'select':''))}${btn('local','ในเครื่อง','',active?'':'select')}</div>
  <p>${active?'20 อันดับสูงสุดของเซิร์ฟเวอร์นี้':(local?'ประวัติการเล่นบนเบราว์เซอร์นี้':'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ • แสดงผลในเครื่อง')}</p>
  ${rows.length?'<table><thead><tr><th>#</th><th>นักล่า</th><th>ผ่าน</th><th>แม่นยำ</th><th>คะแนน</th></tr></thead><tbody>'+rows.map((r,i)=>`<tr><td>${i+1}</td><td>${escapeText(r.name)}</td><td>${r.waves}</td><td>${r.accuracy}%</td><td><b>${r.score}</b></td></tr>`).join('')+'</tbody></table>':'<p>ยังไม่มีคะแนน เล่นโหมดไร้สิ้นสุดให้จบรอบเพื่อฝากชื่อไว้ที่นี่</p>'}`)
}
function story(reset=false){
  modal.close();token=null;events=[];session++
  s=reset?null:read('story',null)
  if(s){
    if(s.phase==='map')map()
    else if(s.phase==='reward'){battle();pickReward()}
    else {battle();if(s.phase==='question')quiz()
    else if(s.phase==='strike'){quiz();if(s.ok)timing(false);else feedback(s.raw)}
    else choose()}
    return
  }
  s=newRun('story',Date.now()>>>0,profile.shards)
  s.point=[52,177];s.first=true;map()
  showModal('intro','บทที่ 1 • ป่ามรกต',`<p>ระยะทางในป่าเริ่มบิดเบี้ยว ผลึกแห่งความยาวแตกออกจากวงแหวนโบราณ เคลต้องผ่านหมาป่าหนามและปลุกหอดูดาวให้กลับมาทำงาน</p><p>แตะหมาป่าบนแผนที่ หรือเดินไปหาด้วยปุ่มลูกศร โจทย์ทุกข้อคิดได้ไม่จำกัดเวลา</p>${btn('close','ออกเดินทาง','map','gold wide')}`)
}
async function infinite(){
  const run=++session;events=[];token=null
  scene('loading');ui.innerHTML='<div class="card center">กำลังเตรียมสนามประลอง…</div>'
  let online
  try{online=await api('start',{})}catch{}
  if(run!==session)return
  token=online?.id
  s=newRun('infinite',online?.seed??Date.now()>>>0)
  encounter(s);battle();choose()
  if(!token)toast('รอบนี้จะเก็บคะแนนในเครื่อง')
}
function checkpoint(){
  if(s.mode==='story')save('story',s)
}
function map(){
  scene('map');keys.clear()
  walker=createActor(world,...s.point)
  ui.innerHTML=`<div class="map-head"><small>บทที่ 01</small> ป่ามรกต <b>♥ ${s.hp}/${s.max}</b></div>
  <div class="destinations"></div><div class="mapbar"><b>${s.first?'ตามล่าหมาป่าที่ทางแยก':!s.route?'เลือกหนึ่งเส้นทาง':'เดินไปยังประตูผลึก'}</b>
  <div class="travel"></div><small>แตะจุดหมายหรือใช้ WASD / ลูกศรเดิน</small></div>`
  const sites=targets()
  for(const [i,b] of sites.entries()){
    $('.destinations').insertAdjacentHTML('beforeend',btn('go:'+i,b[2],'','marker',`style="left:${b[0]/6.4}%;top:${b[1]/3.6}%"`))
    $('.travel').insertAdjacentHTML('beforeend',btn('go:'+i,b[3],b[4]))
  }
  moveWalker(false);checkpoint()
}
function targets(){
  if(s.first)return [[130,177,'หมาป่าหนาม','ต่อสู้กับหมาป่า','sword']]
  if(!s.route)return [[313,95,'บ่อน้ำ','บ่อน้ำ • ฟื้น 30 HP','heart'],[313,285,'หีบสมบัติ','หีบ • พลังโจมตี +8','gem']]
  return [[554,181,'ประตูผลึก','ท้าทายบอส','sword']]
}
function go(x,y){
  walker.path=findPath(world,walker.x,walker.y,x,y)
}
function moveWalker(moving){
  stage.walk(walker,moving,s.first)
}
function stepMap(dt){
  const k=(...ids)=>ids.some(id=>keys.has(id))?1:0
  const intent={x:k('ArrowRight','KeyD')-k('ArrowLeft','KeyA'),y:k('ArrowDown','KeyS')-k('ArrowUp','KeyW')}
  const step=stepActor(world,walker,intent,dt*.145)
  moveWalker(step.travelled>0)
  for(const [x,y,name] of targets()){
    if(Math.hypot(walker.x-x,walker.y-y)>16)continue
    keys.clear();s.point=[walker.x,walker.y]
    let id='Atlas'
    if(s.first){id='Thorn';s.first=false}
    else if(!s.route){
      s.route=name;id='Wisp'
      if(y<150)s.hp=Math.min(s.max,s.hp+30)
      else s.bonus+=8
      toast(y<150?'พรจากบ่อน้ำ • ฟื้นพลังชีวิตสูงสุด 30':'เปิดหีบ • พลังโจมตี +8')
    }
    encounter(s,id);battle();choose();break
  }
}
function battle(){
  scene('fight')
  stage.mount(s.foe.id)
  ui.innerHTML='<div id="hud"></div><section id="panel"></section>'
  hud()
}
function hud(){
  const e=s.foe, i=s.phase==='defend'?s.threat:intent(s)
  const player=s.mode==='story'?'บทที่ 1 • '+s.wave+'/3':'ระลอก '+s.wave+' • '+s.score+' แต้ม'
  const bar=(hp,m)=>`<div class="bar"><div style="width:${hp/m*100}%"></div></div>`
  $('#hud').innerHTML=`<div class="stats"><div><strong>เคล</strong> <b>${s.hp}/${s.max}</b></div>${bar(s.hp,s.max)}
  <div class="charges"><span>${'◆'.repeat(s.energy)}<i>${'◇'.repeat(3-s.energy)}</i></span><span>เกจ ${s.gauge}%</span></div></div>
  <div class="round"><span>${player}</span><small>เทิร์น ${s.turn}</small></div>
  <div class="stats enemy"><div><strong>${e.name}</strong> <b>${e.hp}/${e.max}</b></div>${bar(e.hp,e.max)}
  <div class="threat">${e.armor?'เกราะ '+e.armor+' · ':''}${i.enraged?'คลั่ง · ':''}${i.name} <b>${i.power}</b></div></div>`
}
function choose(){
  scene('fight');hud();checkpoint()
  $('#panel').innerHTML=`<div class="eyebrow">${s.turn===1&&s.foe.id==='Atlas'?'บอสลดความเสียหาย 6 • ใช้ทลายเกราะ':'เลือกสกิล'} ${s.bonus?' · โจมตี +'+s.bonus:''}${s.combo>1?' · คอมโบ ×'+s.combo:''}</div><div class="skills">${skills.map(([n,l,d,,ic],i)=>btn('skill:'+i,`<b>${n}</b> <em>${l}</em><small>${i===2&&s.tired?'โล่ล้า • เกราะ 9 สวน 8':d}</small>`,ic,'skill',i===3&&s.gauge<100||i===1&&s.energy<2?'disabled':'')).join('')}</div>`
}
function quiz(){
  const q=s.q
  scene('quiz')
  $('#panel').innerHTML=`<div class="eyebrow">${skills[s.k][0]} • ${skills[s.k][1]} · ไม่จำกัดเวลา</div>
  <h2>${q.text}</h2>${q.choices?'<div class="choices">'+q.choices.map((v,i)=>btn('ans:'+i,`<em>${'ABCD'[i]}</em> ${v} ${q.suffix||''}`)).join('')+'</div>':
  `<form id="numeric"><input aria-label="คำตอบ" placeholder="ใส่ตัวเลข" inputmode="decimal" maxlength="48" autocomplete="off" required><strong>${q.suffix}</strong>${btn('submit','ร่ายสกิล','star','gold','type="submit"')}</form>`}`
  if(matchMedia('(pointer:fine)').matches)$('#numeric input')?.focus()
}
function submitAnswer(value){
  if(s.phase!=='question')return
  if(!s.q.choices&&!/^(?:[0-9๐-๙]+(?:[.][0-9๐-๙]*)?|[.][0-9๐-๙]+)(?:[Ee][+-]?[0-9๐-๙]{1,2})?$/.test(value.trim())){
    toast('พิมพ์เฉพาะตัวเลข เช่น 0.25 หรือ 2.5e-1');return
  }
  events.push(value)
  const ok=answer(s,value)
  const record=profile.record[s.q.u];record[1]++;if(ok)record[0]++
  save('profile',profile);s.raw=value;checkpoint()
  if(ok){tone('good');timing(false)}
  else{
    tone('fail');feedback(value)
  }
}
function feedback(value){
    const q=s.q
    $('#panel').innerHTML=`<div class="wrong">คุณตอบ ${escapeText(value)} ${q.suffix||''} · คำตอบที่ถูกคือ <b>${q.answer} ${q.suffix||''}</b></div><p>${q.hint}</p><p class="penalty">${s.k===2&&s.tired?'โล่ล้า • เกราะเหลือ 5 และไม่โจมตีสวน':skills[s.k][3]}</p>${btn('resume','ไปต่อ','arrow','gold')}`
}
function timing(defense){
  gate={defense,start:performance.now()+360,elapsed:0,duration:defense?(s.threat.heavy?1350:1580):1750,
    target:[.6,.68,.54,.72][(s.turn+(defense?1:0))%4]}
  scene('timing')
  stage.charge(defense,s.k,defense&&s.shield)
  if(defense)tone('warn')
  $('#panel').innerHTML=`<b>${defense?'ระวัง! '+s.threat.name+' • ป้องกัน':'ตอบถูก! • เสริมพลัง'+skills[s.k][0]}</b>
    <button id="track" data-do="tap" aria-label="กดจับจังหวะ" style="--pos:${gate.target*100}%"><span class="band"></span><span class="sweet"></span><i id="needle"></i></button>
    <span>แตะหรือกด <kbd>Space</kbd> เมื่อตัวชี้อยู่ในช่องสีทอง</span>`
}
function hit(){
  if(!gate)return
  const {start,target,duration,defense}=gate
  const elapsed=performance.now()-start
  if(elapsed<0)return
  gate=null
  const rank=grade(elapsed/duration-target)
  if(defense)receive(rank)
  else launch(rank)
}
function action(t){
  scene('action');$('#panel').innerHTML='<h2>'+t+'</h2>'
}
async function launch(rank){
  const run=session
  const damage=strike(s,rank);events.push(rank)
  action(s.ok?['โจมตีปกติ','จังหวะดี!','สมบูรณ์แบบ!'][rank]+' · '+skills[s.k][0]:'ร่ายพลาด')
  await stage.play({skill:s.k,rank,damage,ok:s.ok,down:!s.foe.hp},hud)
  if(run!==session)return
  if(s.phase==='defend')timing(true)
  else settle()
}
async function receive(rank){
  const run=session
  events.push(rank)
  const {damage,counter}=defend(s,rank)
  action(['ป้องกันพลาด','ตั้งรับได้!','ปัดป้อง • สวนกลับ!'][rank])
  await stage.play({defense:true,guard:s.shield,rank,counter,damage,down:!s.foe.hp,heroDown:!s.hp},hud)
  if(run!==session)return
  if(s.phase==='skill')choose()
  else settle()
}
function settle(){
  if(s.phase==='reward'){pickReward();return}
  const story=s.mode==='story',win=s.phase==='won'
  scene('result')
  if(story){
    save('story',null)
    if(win)profile.clears++
  }else{
    profile.best=Math.max(profile.best,s.score)
    const row={name:'เคล',waves:s.wins,score:s.score,accuracy:pct(s.correct,s.total)}
    save('scores',[row,...read('scores',[])].sort((a,b)=>b.score-a.score).slice(0,20))
  }
  save('profile',profile)
  tone(win?'good':'fail')
  const detail=story?(win?'ผลึกแห่งความยาวกลับคืนสู่หอดูดาวแล้ว':'ผลึกที่เก็บได้จะเพิ่ม HP เริ่มต้นในรอบหน้า'):'ผ่าน '+s.wins+' ระลอก • '+s.score+' คะแนน'
  const post=!story&&token?`<form id="post"><input maxlength="18" aria-label="นามแฝง" placeholder="นามแฝงในตาราง" autocomplete="off" required>${btn('submit','ส่งคะแนน','cup','gold','type="submit"')}</form>`:''
  actors.innerHTML=''
  ui.innerHTML=`<div class="card center result"><div class="eyebrow">${story?'บทที่ 01 • ป่ามรกต':'INFINITE'}</div><h1>${win?'ฟื้นคืนหอดูดาว':'จบการเดินทาง'}</h1>
  <h3>${detail}</h3><p>ตอบถูก ${s.correct} / ${s.total} ข้อ · ความแม่นยำ ${pct(s.correct,s.total)}%</p>
  ${post}<p id="msg">${story?'เก็บผลึกแล้ว '+profile.shards+'/4 · HP เริ่มต้น '+(100+profile.shards*5):token?'ใช้ชื่อสมมติเท่านั้น • คะแนนจะแสดงบนเซิร์ฟเวอร์':'บันทึกในเครื่องแล้ว'}</p>
  <div class="pair">${btn(story?'new':'infinite','เล่นอีกครั้ง','play','gold')}${btn('review','สรุปบทเรียน','book')}</div>
  ${story?'':btn('board','ดูอันดับ','cup','wide')}${btn('home','กลับหน้าหลัก','home','link')}</div>`
}
function pickReward(){
  scene('reward');checkpoint();tone('good')
  $('#panel').innerHTML=`<div class="eyebrow">ชนะ ${s.foe.name} • เลือกพร 1 อย่าง</div><div class="perks">${perks.map(([n,d,i],k)=>btn('perk:'+k,`<b>${n}</b><small>${d}</small>`,i)).join('')}</div>`
}
function selectReward(k){
  events.push(k);reward(s,k)
  if(s.mode==='story'){
    if(profile.shards<4){profile.shards++;save('profile',profile);toast('พบผลึก • HP เริ่มต้นรอบถัดไป +5')}
    map()
  }else{battle();choose()}
}
function onAction(id){
  const [type,a]=id.split(':'),i=Number(a)
  if(type==='tap'){hit();return}
  if(type!=='sound'&&type!=='submit')tone()
  switch(type){
    case 'close':modal.close();break
    case 'exit':
      if(screen==='result'||screen==='loading'){home();break}
      showModal('exit','กลับหน้าหลัก?',`<p>${s.mode==='story'?'บันทึกที่จุดเริ่มเทิร์นหรือทางแยกล่าสุดแล้ว':'รอบนี้จะสิ้นสุดและไม่ได้คะแนน'}</p>${btn('home','กลับหน้าหลัก','home','wide')}`);break
    case 'home':home();break
    case 'story':story();break
    case 'restart':showModal('restart','เริ่มใหม่?',`<p>เริ่มรอบใหม่โดยเก็บผลึกถาวรไว้ ความคืบหน้ารอบเดิมจะหายไป</p>${btn('new','เริ่มใหม่','play','gold wide')}`);break
    case 'new':story(true);break
    case 'infinite':infinite();break
    case 'go':go(...targets()[i]);break
    case 'skill':cast(s,i);events.push(i);checkpoint();quiz();break
    case 'ans':submitAnswer(s.q.choices[i]);break
    case 'resume':launch(0);break
    case 'perk':selectReward(i);break
    case 'board':board();break
    case 'local':board(true);break
    case 'review':{
      const missed=s.history.flatMap(([ok,all],i)=>ok<all?[units[i][0]+' ('+units[i][2]+')']:[])
      const tip=missed.length?'หัวข้อที่ควรทบทวน • '+missed.join(' · '):'รอบนี้ตอบถูกครบทุกข้อ'
      showModal('review','บทเรียนรอบนี้',knowledge(s.history)+'<h3>'+tip+'</h3><p>นับเฉพาะการตอบโจทย์ ผลจับจังหวะไม่มีผลต่อความแม่นยำ</p>'+btn('help','ดูคู่มือ SI','book','wide'));break
    }
    case 'help':help();break
    case 'options':settings();break
    case 'motion':
    case 'sound':
      const key=type==='sound'?'sound':'calm'
      options[key]=!options[key];save('settings',options);controls();tone()
      if(modal.open)settings()
  }
}
game.addEventListener('click',ev=>{
  const button=ev.target.closest('[data-do]')
  if(button){
    if(button.dataset.do==='tap'&&ev.detail!==0)return
    onAction(button.dataset.do)
  }else if(screen==='map'&&!modal.open){
    const r=actors.getBoundingClientRect()
    const x=(ev.clientX-r.left)/r.width*640,y=(ev.clientY-r.top)/r.height*360
    if(x>=0&&x<=640&&y>=0&&y<=360){
      const site=targets().find(([a,b])=>Math.hypot(a-x,b-y)<37)
      if(site)go(...site);else go(x,y)
    }
  }
})
game.addEventListener('pointerdown',ev=>{
  if(gate){ev.preventDefault();hit()}
})
game.addEventListener('submit',async ev=>{
  ev.preventDefault()
  const form=ev.target
  const value=form.querySelector('input').value.trim()
  if(form.id==='numeric')submitAnswer(value)
  if(form.id==='post'&&token){
    if(!/^[\p{L}\p{M}\p{N} _-]{1,18}$/u.test(value)){toast('ใช้ตัวอักษร ตัวเลข เว้นวรรค _ หรือ -');return}
    const run=session,b=form.querySelector('button')
    b.disabled=true
    try{
      await api('finish',{id:token,name:value,events})
      if(session!==run)return
      token=null;form.remove();$('#msg').textContent='ส่งคะแนนแล้ว • เปิดอันดับเพื่อดูผล'
    }catch{
      if(session!==run)return
      b.disabled=false;$('#msg').textContent='ส่งไม่สำเร็จหรือส่งไปแล้ว • เก็บในเครื่องแล้ว'
    }
  }
})
window.addEventListener('keydown',e=>{
  if(modal.open||e.target.tagName==='INPUT'||e.ctrlKey||e.altKey||e.metaKey)return
  if(e.code==='Space'&&gate){e.preventDefault();if(!e.repeat)hit();return}
  if(e.repeat)return
  keys.add(e.code)
  if(screen==='map'&&e.code.startsWith('Arrow'))e.preventDefault()
  const i=Number(e.key)-1
  if(i>=0&&i<4&&['fight','quiz'].includes(screen)){
    const a=screen==='fight'?'skill':'ans'
    document.querySelector('[data-do="'+a+':'+i+'"]')?.click()
  }
  if(e.key==='Enter'&&screen==='quiz'&&s.phase==='strike')$('[data-do="resume"]')?.click()
})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('blur',()=>keys.clear())
document.addEventListener('visibilitychange',()=>{
  if(gate&&!document.hidden)gate.start=performance.now()+300
})
let last=performance.now()
function tick(now){
  const dt=Math.min(45,now-last);last=now
  stage.tick(now)
  if(!modal.open&&screen==='map')stepMap(dt)
  if(gate&&!document.hidden){
    const p=Math.max(0,(now-gate.start)/gate.duration)
    $('#needle').style.left=(p*100)+'%'
    if(p>=1)hit()
  }
  requestAnimationFrame(tick)
}
$('#dust').innerHTML=Array.from({length:38},(_,i)=>`<i style="left:${Math.random()*100}%;top:${20+Math.random()*80}%;animation-delay:-${i*1.3}s;animation-duration:${6+Math.random()*6}s"></i>`).join('')
for(const id of ['Kael','KaelStrike','KaelStride','Wisp','Atlas','Thorn','grove']){new Image().src=imageURL(id)}
home();requestAnimationFrame(tick)

