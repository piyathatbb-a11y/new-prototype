// Both browser and score verifier consume these deterministic rules.
export const units = [
  ['ความยาว','เมตร','m','m'], ['มวล','กิโลกรัม','kg','g'], ['เวลา','วินาที','s','s'],
  ['กระแสไฟฟ้า','แอมแปร์','A','A'], ['อุณหภูมิอุณหพลวัต','เคลวิน','K','K'],
  ['ปริมาณสาร','โมล','mol','mol'], ['ความเข้มการส่องสว่าง','แคนเดลา','cd','cd']
]
export const prefixes = [['M',6,'เมกะ'],['k',3,'กิโล'],['',0,'ไม่มีคำนำหน้า'],['c',-2,'เซนติ'],['m',-3,'มิลลิ'],['µ',-6,'ไมโคร'],['n',-9,'นาโน']]
export const skills = [
  ['ฟันประกาย','ง่าย','โจมตี 20 • พลัง +1','พลังโจมตีเหลือ 30% และไม่ได้พลังเพิ่ม','sword'],
  ['ทลายเกราะ','กลาง','โจมตี 42 • พลัง −2','เสีย 2 พลัง โจมตี 10 และไม่ทำลายเกราะ','break'],
  ['โล่ผลึก','ง่าย','เกราะ 18 • สวน 10','เกราะเหลือ 9 และไม่โจมตีสวน','shield'],
  ['ดาบพิพากษา','ยาก','โจมตี 78 • เกจ 100','โจมตีพลาดและเสียเกจ 50','star']
]
export const perks = [['คมดาบอรุณ','เพิ่มพลังโจมตี 5 ทุกท่า','sword'],['พรจากธารา','ฟื้น 32 HP และเพิ่ม HP สูงสุด 12','heart'],['สะเก็ดดารา','เพิ่มเกจ 40 และเติมพลังจนเต็ม','star']]
export const beasts = {
  Thorn:['หมาป่าหนาม',65,14,'เขี้ยวพฤกษา','ตะปบฉีกเกราะ'],
  Wisp:['นกฮูกรัตติกาล',86,16,'ขนนกพิษ','พายุราตรี'],
  Atlas:['แอตลาส ผู้เฝ้าผลึก',158,21,'กำปั้นศิลา','แผ่นดินสะเทือน']
}
function pick(s, list) {
  s.seed=(Math.imul(1664525,s.seed)+1013904223)>>>0
  return list[Math.floor(s.seed/4294967296*list.length)]
}
function shuffle(s, a) {
  const out=[]
  while(a.length)out.push(...a.splice(pick(s,a.map((_,i)=>i)),1))
  return out
}
// Construct decimal strings from integer mantissas. No binary float distractors.
export function decimal(n,power) {
  let t=String(n)
  if(power>=0)return t+'0'.repeat(power)
  t=t.padStart(1-power,'0')
  return (t.slice(0,power)+'.'+t.slice(power)).replace(/0+$/,'').replace(/\.$/,'')
}
export function question(s,k) {
  const level=[0,1,0,2][k]
  if(!s.deck.length)s.deck=shuffle(s,units.map((_,i)=>i))
  const repeat=s.review.findIndex(r=>r.at<=s.total && r.level===level)
  const old=repeat<0?null:s.review.splice(repeat,1)[0]
  const u=old?.u??s.deck.pop()
  const [quantity,name,base,stem]=units[u]
  const kind=old?.kind??(level===0?pick(s,['symbol','prefix','convert']):'convert')
  const meta={u,level,kind}
  if(kind==='symbol'){
    const answers=shuffle(s,units.map(v=>v[2]).filter(v=>v!==base)).slice(0,3)
    return {...meta,text:'หน่วยฐาน SI ของ'+quantity+' ใช้สัญลักษณ์ใด',answer:base,
      choices:shuffle(s,[base,...answers]),hint:quantity+' มีหน่วยฐานเป็น'+name+' ('+base+')'}
  }
  if(kind==='prefix'){
    const pre=old?.pair?.[0]??pick(s,[0,1,3,4,5,6])
    const [code,p,label]=prefixes[pre]
    const answer=decimal(1,p)
    return {...meta,pair:[pre],text:'คำนำหน้า '+label+' ('+code+') มีตัวคูณเท่าใด',answer,
      choices:shuffle(s,[answer,...shuffle(s,prefixes.filter(a=>a[1]!==p).map(a=>decimal(1,a[1]))).slice(0,3)]),
      hint:label+' เขียนแทนด้วย '+code+' หมายถึง 10 ยกกำลัง '+p+' หรือ '+answer+' เท่า'}
  }
  const pair=old?.pair??pick(s,[
    [[1,2],[2,4],[3,2],[4,2],[2,1]],
    [[1,2],[2,1],[2,4],[4,2],[5,4],[1,3],[4,5],[3,4]],
    [[1,4],[0,1],[5,2],[6,4],[3,5],[4,1],[5,3],[4,6]]
  ][level])
  const [a,b]=pair.map(i=>prefixes[i])
  const from=a[0]+stem, to=b[0]+stem, delta=a[1]-b[1]
  const n=pick(s,level?[12,25,32,48,56,64,75,125,225,375]:[1,2,3,4,5,6,8,9])
  const p=level===0?0:level===1?pick(s,[-1,0,1]):pick(s,[-3,-2,-1])
  const value=decimal(n,p),answer=decimal(n,p+delta)
  const op=(delta>0?' × ':' ÷ ')+decimal(1,Math.abs(delta))
  return {...meta,pair,text:value+' '+from+' = ? '+to,answer,suffix:to,
    choices:level===0?shuffle(s,[0,-1,1,-2*delta].map(i=>decimal(n,p+delta+i))):null,
    hint:from+' → '+to+' เลื่อนจุดไปทาง'+(delta>0?'ขวา':'ซ้าย')+' '+Math.abs(delta)+' ตำแหน่ง · '+value+op+' = '+answer+' '+to}
}
export function matches(q,raw){
  if(typeof raw!=='string'||raw.length>48)return false
  if(q.choices)return raw===q.answer
  const t=raw.trim().replace(/[๐-๙]/g,d=>String(d.charCodeAt(0)-3664))
  if(!/^(?:\d+(?:\.\d*)?|\.\d+)(?:[Ee][+-]?\d{1,2})?$/.test(t))return false
  const [num,exp]=t.toLowerCase().split('e')
  const [whole,frac='']=num.split('.')
  const digits=(whole+frac).replace(/^0+/,'')
  return !!digits&&decimal(digits,Number(exp||0)-frac.length)===q.answer
}
export function newRun(mode,seed,legacy=0){
  const max=100+(mode==='story'?Math.min(4,legacy)*5:0)
  return {mode,seed,max,hp:max,energy:2,gauge:0,bonus:0,total:0,correct:0,wins:0,score:0,
    deck:[],review:[],history:units.map(()=>[0,0]),phase:'map',route:'',wave:1,combo:0}
}
export function encounter(s,id){
  const extra=s.mode==='infinite'?s.wins:0
  id=id??['Thorn','Wisp','Atlas'][extra%3]
  const [name,hp,atk]=beasts[id]
  const max=hp+extra*9
  s.foe={id,name,hp:max,max,atk:atk+extra*2,armor:id==='Atlas'?6:0}
  s.wave=s.wins+1;s.turn=1;s.phase='skill';s.wavePoints=0;s.tired=false
}
export function intent(s){
  const e=s.foe, enraged=e.id==='Atlas'&&e.hp<=e.max/2
  const heavy=s.turn%(enraged?2:3)===0
  return {name:beasts[e.id][heavy?4:3],power:e.atk+(heavy?12:0)+(enraged?4:0)+Math.max(0,s.turn-7)*4,heavy,enraged}
}
export function cast(s,k){
  if(s.phase!=='skill'||!Number.isInteger(k)||!skills[k]||k===1&&s.energy<2||k===3&&s.gauge<100)throw Error('skill')
  s.k=k;s.q=question(s,k);s.phase='question'
  return s.q
}
export function answer(s,value){
  if(s.phase!=='question'||typeof value!=='string'||value.length>48)throw Error('answer')
  const q=s.q
  if(q.choices&&!q.choices.includes(value))throw Error('choice')
  s.ok=matches(q,value);s.total++;s.history[q.u][1]++
  if(s.ok){
    s.correct++;s.history[q.u][0]++;s.combo++
    if(s.wavePoints<60){s.wavePoints+=10;s.score+=10}
  }else{
    s.combo=0
    const {u,kind,level,pair}=q
    if(s.review.length<12)s.review.push({u,kind,level,pair,at:s.total+3})
  }
  s.phase='strike'
  return s.ok
}
export function grade(offset) {
  return Math.abs(offset)<=.055?2:Math.abs(offset)<=.15?1:0
}
function finish(s){
  s.wins++;s.score+=100
  s.phase=s.mode==='story'&&s.foe.id==='Atlas'?'won':'reward'
}
export function strike(s,rank){
  if(s.phase!=='strike'||![0,1,2].includes(rank)||!s.ok&&rank!==0)throw Error('strike')
  const {k,ok,foe:e}=s
  s.threat=intent(s)
  const tired=k===2&&s.tired
  const base=ok?[20,42,tired?8:10,78][k]+s.bonus:[6,10,0,0][k]
  if(k===0&&ok)s.energy=Math.min(3,s.energy+1)
  if(k===1){s.energy-=2;if(ok)e.armor=0}
  if(k===3)s.gauge-=ok?100:50
  else if(ok)s.gauge=Math.min(100,s.gauge+20)
  s.shield=k===2?(tired?(ok?9+rank:5):(ok?18+rank*3:9)):0
  s.tired=k===2
  const damage=base?Math.max(1,Math.round(base*[1,1.12,1.35][rank])-e.armor):0
  e.hp=Math.max(0,e.hp-damage)
  if(e.hp===0)finish(s)
  else s.phase='defend'
  return damage
}
export function defend(s,rank) {
  if(s.phase!=='defend'||![0,1,2].includes(rank))throw Error('defend')
  const damage=Math.max(0,Math.round(s.threat.power*[1,.45,0][rank])-s.shield)
  const counter=rank===2?7:0
  s.hp=Math.max(0,s.hp-damage);s.foe.hp=Math.max(0,s.foe.hp-counter)
  if(counter)s.gauge=Math.min(100,s.gauge+10)
  s.turn++;s.phase=s.hp?'skill':'lost'
  if(s.foe.hp===0)finish(s)
  return {damage,counter}
}
export function reward(s,k){
  if(s.phase!=='reward'||![0,1,2].includes(k))throw Error('reward')
  if(k===0)s.bonus+=5
  if(k===1){s.max+=12;s.hp=Math.min(s.max,s.hp+32)}
  if(k===2){s.gauge=Math.min(100,s.gauge+40);s.energy=3}
  if(s.mode==='infinite')encounter(s)
  else s.phase='map'
}
// No client score, totals or wave count are trusted. Timing grades are self-reported.
export function replay(seed,events){
  if(!Array.isArray(events)||events.length>20000)throw Error('length')
  const s=newRun('infinite',seed);encounter(s)
  for(const v of events){
    switch(s.phase){
      case 'skill':cast(s,v);break
      case 'question':answer(s,v);break
      case 'strike':strike(s,v);break
      case 'defend':defend(s,v);break
      case 'reward':reward(s,v);break
      default:throw Error('finished')
    }
  }
  if(s.phase!=='lost')throw Error('unfinished')
  return s
}
