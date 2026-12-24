import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {Mind} from '../desktop/apps/stage-tamagotchi/src/main/aylin/mind.mjs'
import {studio} from '../desktop/apps/stage-tamagotchi/src/main/aylin/proxy.mjs'
import {playback} from '../desktop/apps/stage-tamagotchi/src/main/aylin/playback.mjs'
import {makeRequest, reader} from '../desktop/apps/stage-tamagotchi/src/main/aylin/conversation.mjs'
const model='qwen3-vl:8b'
const error='the prompt is longer than the context length currently available to the model; shorten the prompt, adjust the context length in settings, or use a model with a longer context length'
async function fixture(t,handler){
  const mind=new Mind()
  mind.settings({leerVoz:true})
  const spoken=[],calls=[]
  const upstream=createServer(async(req,res)=>{
    if(req.url==='/api/tags')return res.end(JSON.stringify({models:[{name:'qwen3:8b',size:150},{name:model,size:210}]}))
    const chunks=[]
    for await(const chunk of req)chunks.push(chunk)
    const request=JSON.parse(Buffer.concat(chunks))
    calls.push(request)
    handler(res,request,calls.length)
  }).listen(0,'127.0.0.1')
  await once(upstream,'listening')
  const bridge=studio(mind,'test','http://127.0.0.1:'+upstream.address().port,()=>text=>spoken.push(text)).listen(0,'127.0.0.1')
  await once(bridge,'listening')
  t.after(()=>{bridge.close();upstream.close();mind.db.close()})
  const api=(path,opts={})=>fetch('http://127.0.0.1:'+bridge.address().port+'/v1/'+path,{...opts,headers:{Authorization:'Bearer test'}})
  const ask=body=>api('chat/completions',{method:'POST',body:JSON.stringify({model,...body})})
  return {mind,spoken,calls,ask,api}
}
const rejectLong=res=>{
  res.statusCode=400
  res.end(JSON.stringify({error:JSON.stringify({error:{message:error,type:'invalid_request_error',param:null,code:null}})}))
}
test('Qwen3-VL retries the exact nested 400, keeps final multimodal input, speaks and remembers once',async t=>{
  const {api,ask,mind,calls,spoken}=await fixture(t,(res,_,n)=>{
    if(n<3)return rejectLong(res)
    for(const s of ['¡Ah! ','¿Qué pasó?'])res.write('data: '+JSON.stringify({choices:[{delta:{content:s}}]})+'\n\n')
    res.end('data: [DONE]\n\n')
  })
  const catalogue=await (await api('models')).json()
  assert.equal(catalogue.preferred,model)
  assert.equal(mind.c.modelo,model)
  const last={role:'user',content:[{type:'text',text:'uh'},{type:'image_url',image_url:{url:'data:image/png;base64,AA=='}}]}
  const history=Array.from({length:400},(_,i)=>({role:i%2?'assistant':'user',content:'anterior '.repeat(20)}))
  const response=await ask({stream:true,messages:[{role:'system',content:'ASISTENTE '.repeat(2000)},...history,last],tools:[{description:'x'.repeat(9000)}]})
  assert.equal(response.status,200)
  assert.match(await response.text(),/Qué pasó/)
  assert.equal(calls.length,3)
  assert.ok(JSON.stringify(calls[0]).length<6800)
  for(const request of calls){
    assert.deepEqual(request.messages.at(-1),last)
    assert.equal(request.model,model)
    assert.doesNotMatch(request.messages[0].content,/ASISTENTE/)
    assert.match(request.messages[0].content,/Aylin/)
  }
  assert.equal(calls[2].messages.length,2)
  assert.ok(calls[2].messages[0].content.length<=380)
  assert.equal(mind.state().events.length,1)
  assert.equal(spoken.join(' '),'¡Ah! ¿Qué pasó?')
})
test('other failures are not retried and no failed turn is spoken or written',async t=>{
  const {ask,calls,mind,spoken}=await fixture(t,res=>{res.statusCode=400;res.end('{"error":{"message":"invalid image"}}')})
  const r=await ask({messages:[{role:'user',content:'hola'}]})
  assert.equal(r.status,400)
  assert.equal((await r.json()).error,'invalid image')
  assert.equal(calls.length,1)
  assert.equal(mind.state().events.length,0)
  assert.deepEqual(spoken,[])
})
test('oversized last message is never silently truncated',async t=>{
  const {ask,calls}=await fixture(t,rejectLong)
  const text='á'.repeat(18000)
  const r=await ask({messages:[{role:'user',content:text}]})
  assert.equal(r.status,400)
  assert.match((await r.json()).error,/sin historial/)
  assert.equal(calls[2].messages.at(-1).content,text)
})
test('plain non-streaming chat reads only the visible reply and respects the switch',async t=>{
  const {ask,spoken,mind}=await fixture(t,res=>res.end(JSON.stringify({choices:[{message:{content:'<think>interno</think> Hola, David.'}}]})))
  const request={messages:[{role:'user',content:'hola'}]}
  await (await ask(request)).text()
  mind.settings({leerVoz:false})
  await (await ask(request)).text()
  assert.deepEqual(spoken,['Hola, David.'])
})
test('speech handles fragmented event stream without duplication or tool markup',()=>{
  const lines=[],out=reader(s=>lines.push(s))
  const raw='data: '+JSON.stringify({choices:[{delta:{content:'<|ACT abc|> Me parece bien.'}}]})+'\r\n'
  for(const ch of raw)out.feed(ch)
  out.finish();out.finish()
  assert.deepEqual(lines,['Me parece bien.'])
})
test('active tool calls keep the request and result in the same context',()=>{
  const messages=[{role:'user',content:'verifica'},{role:'assistant',tool_calls:[{id:'a'}]},{role:'tool',tool_call_id:'a',content:'ok'}]
  const result=makeRequest({messages,tools:[{name:'check'}]},model,'Aylin',2)
  assert.deepEqual(result.messages.slice(1),messages)
  assert.equal(result.tools.length,1)
})
test('fallback uses Piper first, then native Windows with a visible status',async()=>{
  const attempted=[],status=[]
  const cfg={leerVoz:true,vozNatural:true}
  const engine=playback(()=>cfg,async(s,natural)=>{attempted.push(natural?'K':'P');throw Error('missing')},async()=>attempted.push('W'),()=>{},s=>status.push(s))
  const say=engine.begin()
  await say('Texto uno.')
  await say('Texto dos.')
  assert.deepEqual(attempted,['K','P','W','W'])
  assert.match(status.at(-1),/Windows.*Kokoro.*Piper/)
  assert.ok(!engine.active())
})
test('cancel invalidates pending pieces and prevents a late fallback',async()=>{
  let fail
  const spoken=[]
  const engine=playback(()=>({leerVoz:true}),s=>new Promise((_,reject)=>{spoken.push(s);fail=reject}),async()=>spoken.push('native'),()=>{},()=>{})
  const say=engine.begin()
  const first=say('primera'),second=say('segunda')
  await new Promise(resolve=>setImmediate(resolve))
  engine.cancel()
  fail(Error('stopped'))
  await Promise.all([first,second])
  assert.deepEqual(spoken,['primera'])
})
test('editable adult persona and examples survive compact prompt',()=>{
  const m=new Mind()
  m.settings({edad:27,muestras:'Tú: hola / Aylin: ya era hora, oye.'})
  const prompt=m.prompt('uh')
  assert.match(prompt,/femenino de 27 años/)
  assert.match(prompt,/ya era hora/)
  assert.throws(()=>m.settings({edad:10}))
  assert.ok(prompt.length<2000)
})
