// Independent of graphics and wall clock. Equal seed and answer stream per strategy.
import {newRun,encounter,cast,answer,strike,defend,reward} from '../public/battle.mjs'
for(const mode of ['story','infinite']){
 for(const skill of ['balanced','guard','slash']){
  for(const [accuracy,rank] of [[.5,0],[.8,0],[.8,1],[1,2]]){
   let cleared=0,count=0,completed=0
   for(let seed=1;seed<=200;seed++){
    const s=newRun(mode,seed)
    let rnd=seed+60000
    encounter(s,'Thorn')
    while(!['won','lost'].includes(s.phase)&&s.wins<12&&s.total<200){
     if(s.phase==='reward'){
      reward(s,s.hp<65?1:0)
      if(mode==='story'){
       if(s.wins===1)s.bonus+=8
       encounter(s,s.wins===1?'Wisp':'Atlas')
      }
     }
     const k=skill==='guard'?2:skill==='slash'?0:s.gauge===100?3:s.energy>=2?1:0
     const q=cast(s,k)
     const correct=(rnd=Math.imul(rnd,48271)>>>0)/2**32<accuracy
     answer(s,correct?q.answer:q.choices?.find(v=>v!==q.answer)||'0')
     strike(s,correct?rank:0)
     if(s.phase==='defend')defend(s,rank)
    }
    count+=s.total;cleared+=s.wins
    if(s.phase==='won')completed++
   }
   console.log(mode,skill,accuracy,rank,'wins%',completed/2,'mean clears',cleared/200,'questions',count/200)
  }
 }
}
