import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { mkdirSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { randomBytes,randomUUID } from 'node:crypto'
import { replay } from './public/battle.mjs'

const port=Number(process.env.PORT||4180)
const dir=process.env.DATA_DIR||'data'
mkdirSync(dir,{recursive:true})
const db=new DatabaseSync(dir+'/scores.sqlite')
db.exec(`CREATE TABLE IF NOT EXISTS runs (
 id TEXT PRIMARY KEY, seed INTEGER NOT NULL, started INTEGER NOT NULL,
 name TEXT, score INTEGER, waves INTEGER, accuracy INTEGER
); CREATE INDEX IF NOT EXISTS top ON runs(score DESC,waves DESC);`)
const ranking=db.prepare('SELECT name,score,waves,accuracy FROM runs WHERE score IS NOT NULL ORDER BY score DESC,waves DESC,accuracy DESC,started LIMIT 20')
const finish=db.prepare('UPDATE runs SET name=?,score=?,waves=?,accuracy=? WHERE id=? AND score IS NULL')
const types={html:'text/html',mjs:'text/javascript',css:'text/css',png:'image/png',json:'application/json',txt:'text/plain'}
const server=createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Cache-Control','no-store')
  const send=(code,data)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data))}
  const path=req.url.split('?')[0]
  try {
    if(req.method==='GET'){
      if(path==='/api/top')return send(200,ranking.all())
      const file=path==='/'?'index.html':path.slice(1)
      if(!/^[a-zA-Z0-9-]+\.(html|mjs|css|png|json|txt)$/.test(file))return send(404,{})
      const buf=await readFile(new URL('./public/'+file,import.meta.url))
      res.writeHead(200,{'Content-Type':types[file.split('.')[1]]});res.end(buf);return
    }
    if(req.method!=='POST'||req.headers['content-type']!=='application/json')return send(400,{})
    if(path==='/api/start'){
      const id=randomUUID(),seed=randomBytes(4).readUInt32LE()
      db.prepare('DELETE FROM runs WHERE score IS NULL AND started<?').run(Date.now()-7*86400000)
      db.prepare('INSERT INTO runs(id,seed,started) VALUES(?,?,?)').run(id,seed,Date.now())
      return send(201,{id,seed})
    }
    if(path==='/api/finish'){
      let body=''
      req.setEncoding('utf8')
      for await(const part of req){body+=part;if(body.length>500000)return send(413,{})}
      const {id,name,events}=JSON.parse(body)
      if(typeof id!=='string'||typeof name!=='string'||!/^[\p{L}\p{M}\p{N} _-]{1,18}$/u.test(name)||!name.trim())return send(400,{})
      const run=db.prepare('SELECT seed,score FROM runs WHERE id=?').get(id)
      if(!run||run.score!==null)return send(409,{})
      const s=replay(run.seed,events)
      if(!finish.run(name.trim(),s.score,s.wins,Math.round(s.correct*100/s.total),id).changes)return send(409,{})
      return send(200,{score:s.score})
    }
    send(404,{})
  }catch(e){
    if(e.code==='ENOENT')return send(404,{})
    if(e.code?.includes('SQLITE')){console.error(e.message);return send(503,{})}
    send(400,{})
  }
})
server.listen(port,process.env.HOST||'127.0.0.1',()=>console.log('Unit Hunter • http://localhost:'+server.address().port))

