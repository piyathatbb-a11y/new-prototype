import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {newRun,encounter,cast,answer,strike,defend,question,matches,replay,grade,reward} from '../public/battle.mjs'
import {createMapRuntime,findPath,stepActor,createActor} from '../public/map-runtime.mjs'
test('numeric answers, exact decimal and Thai digits',()=>{
 const q={answer:'0.025'}
 for(const a of ['.025','0.0250','๒.๕e-๒','25e-3'])assert(matches(q,a),a)
 for(const a of ['','0.02501','25','NaN','-.025','0.025 m','0.025000000000000001'])assert(!matches(q,a),a)
 assert(!matches({answer:'m',choices:['m','M']},'M'))
})
test('all 7 units, unique choices, power-of-ten conversions',()=>{
 const s=newRun('story',98128)
 const seen=new Set()
 for(let i=0;i<4200;i++){
   const q=question(s,i%4);seen.add(q.u)
   assert(matches(q,q.answer))
   if(q.choices){
     assert.equal(new Set(q.choices).size,4)
     assert(q.choices.includes(q.answer))
   }
   if(q.kind==='convert'){
     const [a,b]=q.pair.map(i=>[6,3,0,-2,-3,-6,-9][i])
     assert(Math.abs(Number(q.text.split(' ')[0])*10**(a-b)/Number(q.answer)-1)<1e-9)
   }
 }
 assert.equal(seen.size,7)
})
test('guard loss, gauge, shatter, repeated submit blocked',()=>{
 const s=newRun('story',23,19)
 assert.equal(s.max,120);encounter(s,'Atlas')
 assert.throws(()=>cast(s,3))
 const q=cast(s,2)
 answer(s,q.choices.find(x=>x!==q.answer))
 assert.throws(()=>answer(s,q.answer))
 assert.equal(strike(s,0),0)
 assert.equal(defend(s,0).damage,12)
 answer(s,cast(s,1).answer)
 assert.equal(strike(s,0),42);assert.equal(s.foe.armor,0);assert.equal(s.energy,0)
 assert.equal(defend(s,2).counter,7);assert.equal(s.gauge,30)
 assert.throws(()=>cast(s,1))
})
test('failed skills have different penalties; review only after 3 intervening questions',()=>{
 const s=newRun('story',92);encounter(s,'Atlas')
 s.gauge=100
 const q=cast(s,3)
 answer(s,'99999999');strike(s,0)
 assert.equal(s.gauge,50)
 defend(s,0)
 for(let i=0;i<3;i++){
   answer(s,cast(s,0).answer);strike(s,0);defend(s,2)
 }
 const r=cast(s,3)
 assert.equal(q.u,r.u);assert.deepEqual(q.pair,r.pair)
})
test('infinite replay checks transitions, cap per wave, no inherited story buffs',()=>{
 const s=newRun('infinite',1953,4),events=[]
 encounter(s);assert.equal(s.max,100)
 while(s.phase!=='lost'){
   if(s.phase==='reward'){events.push(0);reward(s,0)}
   const q=cast(s,2)
   const v=s.wins? q.choices.find(x=>x!==q.answer):q.answer
   events.push(2,v,0);answer(s,v);strike(s,0)
   if(s.phase==='defend'){const r=s.wins?0:1;events.push(r);defend(s,r)}
 }
 assert.equal(s.score,160)
 assert.deepEqual(replay(1953,events),s)
 assert.throws(()=>replay(1953,events.slice(0,-1)))
 assert.throws(()=>replay(1953,[3,...events]))
 assert.throws(()=>replay(1953,[...events,1]))
})
test('consecutive guards weaken until a different skill is used',()=>{
 const s=newRun('story',27);encounter(s,'Atlas')
 for(const [k,shield] of [[2,18],[2,9],[0,0],[2,18]]){
   answer(s,cast(s,k).answer);strike(s,0)
   assert.equal(s.shield,shield)
   defend(s,0)
 }
})
test('timing grades',()=>assert.deepEqual([0,.05,-.11,.17].map(grade),[2,2,1,0]))
test('map routes from the wolf to each branch and gate',()=>{
 const data=JSON.parse(readFileSync(new URL('../public/map.json',import.meta.url)))
 const world=createMapRuntime(data)
 for(const mid of data.interactions.slice(0,2)){
   const a=createActor(world,52,177)
   for(const {x,y} of [{x:130,y:177},mid,data.interactions[2]]){
     a.path=findPath(world,a.x,a.y,x,y)
     assert(a.path)
     for(let i=0;i<1000&&a.path;i++)stepActor(world,a,null,3)
     assert(Math.hypot(a.x-x,a.y-y)<2)
   }
 }
})

