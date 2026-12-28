import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { gate } from '../desktop/apps/stage-tamagotchi/src/renderer/mic-gate.ts'
import { Mind } from '../desktop/apps/stage-tamagotchi/src/main/aylin/mind.mjs'
import { studio } from '../desktop/apps/stage-tamagotchi/src/main/aylin/proxy.mjs'

test('microphone drops noise, keeps speech onset, detects a pause and bounds continuous input',()=>{
  const capture=gate()
  const push=v=>capture(new Float32Array(1024).fill(v),.02).audio
  for(let i=0;i<180;i++)assert.equal(push(.001),undefined)
  push(.1)
  for(let i=0;i<10;i++)assert.equal(push(0),undefined)
  for(let i=0;i<10;i++)assert.equal(push(.5),undefined)
  for(let i=0;i<7;i++)assert.equal(push(0),undefined)
  const pcm=push(0)
  assert.ok(pcm instanceof Int16Array)
  assert.equal(pcm.filter(v=>v===16384).length,10240)
  let clip
  for(let i=0;i<500&&!clip;i++)clip=push(.2)
  assert.ok(clip.byteLength<=960000)
})
test('old profile activates private behaviour once and later opt-outs persist',()=>{
  const dir=mkdtempSync(join(tmpdir(),'aylin-11-'))
  const path=join(dir,'db')
  try{
    let m=new Mind(path)
    m.settings({ensayos:false,autonomía:false,taller:false,ausente:false,ideasPrivadas:false,modelo:'b:1'})
    m.db.exec('DROP TABLE module_version')
    m.db.close()
    m=new Mind(path)
    assert.ok(m.c.ensayos&&m.c.taller&&m.c.ideasPrivadas&&m.c.ausente&&m.c.autonomía)
    assert.equal(m.c.percepción,false)
    assert.equal(m.c.modelo,'b:1')
    m.settings({ensayos:false,taller:false})
    m.db.close()
    m=new Mind(path)
    assert.equal(m.c.ensayos,false)
    assert.equal(m.c.taller,false)
    m.db.close()
  }finally{rmSync(dir,{recursive:true,force:true})}
})
test('local catalogue, model-specific vision and GPU, preloading, transcription and streamed spoken turn',async t=>{
  const mind=new Mind()
  mind.settings({modelo:'custom:3b',leerVoz:false})
  const calls=[],spoken=[]
  const backend=createServer(async(req,res)=>{
    let raw=''
    for await(const chunk of req)raw+=chunk
    const body=raw?JSON.parse(raw):{}
    calls.push([req.url,body])
    const json=value=>res.end(JSON.stringify(value))
    if(req.url==='/api/tags')return json({models:['qwen3-vl:8b','custom:3b','otro:latest','remote:cloud','embed:test'].map(name=>({name,size:500}))})
    if(req.url==='/api/ps')return json({models:[{name:'custom:3b',size:500,size_vram:410,context_length:4096}]})
    if(req.url==='/api/show')return json({capabilities:body.model==='custom:3b'?['completion','vision']:['completion']})
    if(req.url==='/api/generate')return json({done:true})
    if(body.reasoning_effort){res.statusCode=400;return json({error:'reasoning not supported'})}
    res.setHeader('Content-Type','text/event-stream')
    for(const content of ['Ya veo. ','Qué curioso.'])res.write('data: '+JSON.stringify({choices:[{delta:{content}}]})+'\n\n')
    res.end('data: [DONE]\n\n')
  }).listen(0,'127.0.0.1')
  await once(backend,'listening')
  let heard=0,forced=false,done=false
  const proxy=studio(mind,'key','http://127.0.0.1:'+backend.address().port,
    flag=>{forced=flag;return async line=>{spoken.push(line);await new Promise(r=>setTimeout(r,20));done=true}},
    async audio=>{heard=Buffer.from(audio,'base64').length;return 'hola'},async()=>'Preparada').listen(0,'127.0.0.1')
  await once(proxy,'listening')
  t.after(()=>{proxy.close();backend.close();mind.db.close()})
  const api=(path,body)=>fetch('http://127.0.0.1:'+proxy.address().port+'/v1/'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer key'},body})
  assert.deepEqual((await (await api('models')).json()).data.map(x=>x.id),['qwen3-vl:8b','custom:3b','otro:latest'])
  const stats=await (await api('runtime?model=custom%3A3b')).json()
  assert.deepEqual(stats.capabilities,['completion','vision'])
  assert.equal(stats.vram,410)
  assert.equal((await api('runtime?model=remote:cloud')).status,400)
  assert.equal((await (await api('prepare','{}')).json()).voice,'Preparada')
  assert.equal(calls.find(x=>x[0]==='/api/generate')[1].model,'custom:3b')
  assert.equal((await api('hear',Buffer.alloc(11))).status,400)
  assert.equal((await api('hear',Buffer.alloc(960002))).status,413)
  assert.equal((await (await api('hear',Buffer.alloc(12000))).json()).text,'hola')
  assert.equal(heard,12000)
  const stream=await api('chat/completions',JSON.stringify({model:'auto',stream:true,aylinVoice:true,messages:[{role:'user',content:'hola'}]}))
  await stream.text()
  assert.ok(forced&&done)
  assert.deepEqual(spoken,['Ya veo.','Qué curioso.'])
  assert.equal(calls.at(-1)[1].model,'custom:3b')
  assert.equal(calls.at(-1)[1].aylinVoice,undefined)
})
