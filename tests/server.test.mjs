import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fork} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {newRun,encounter,cast,answer,strike,defend} from '../public/battle.mjs'

test('shared board recalculates scores, accepts one result and survives a restart',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'hunter-test-'))
  let child,base
  async function start(){
    child=fork(new URL('../server.mjs',import.meta.url),[],{silent:true,env:{...process.env,HOST:'127.0.0.1',PORT:'0',DATA_DIR:dir}})
    const [line]=await once(child.stdout,'data')
    base='http://127.0.0.1:'+String(line).trim().split(':').at(-1)+'/api/'
  }
  async function stop(){
    if(child?.exitCode===null){
      const stopped=once(child,'exit')
      child.kill()
      await stopped
    }
  }
  const post=(action,body)=>fetch(base+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
  try {
    await start()
    const {id,seed}=await (await post('start',{})).json()
    const s=newRun('infinite',seed);encounter(s)
    const events=[]
    while(s.hp>0){
      const q=cast(s,0),v=s.turn===1?q.answer:q.choices.find(a=>a!==q.answer)
      answer(s,v);strike(s,0);defend(s,0)
      events.push(0,v,0,0)
    }
    const result={id,name:'เคล',events,score:999999}
    assert.equal((await post('finish',{...result,events:[]})).status,400)
    assert.equal((await post('finish',result)).status,200)
    assert.equal((await post('finish',result)).status,409)
    await stop();await start()
    const top=await (await fetch(base+'top')).json()
    assert.equal(top.length,1);assert.equal(top[0].score,10);assert.equal(top[0].name,'เคล')
  }finally{
    await stop()
    rmSync(join(dir,'scores.sqlite'),{force:true})
    const {rmdirSync}=await import('node:fs')
    rmdirSync(dir)
  }
})
