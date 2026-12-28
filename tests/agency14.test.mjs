import test from 'node:test'
import assert from 'node:assert/strict'
import {Mind} from '../desktop/apps/stage-tamagotchi/src/main/aylin/mind.mjs'
import {agency} from '../desktop/apps/stage-tamagotchi/src/main/aylin/agency.mjs'
import {services} from '../desktop/apps/stage-tamagotchi/src/main/aylin/public-services.mjs'

const text='La luz de una ventana cambia por completo una foto nocturna.'
const config={op:'save',enabled:true,mode:'auto',web:false,topics:'Fotografía;Música',hours:12}
async function setup(t,override={}){
  const m=new Mind()
  const hour=new Date().getHours()
  m.c.desde=(hour+3)%24
  m.c.hasta=(hour+4)%24
  const effects=[]
  const svc={
    connect:async()=>'prueba',
    think:async p=>p.startsWith('Elige')?{index:0}:{texto:text},
    post:async value=>{effects.push(value);return '42'},
    verify:async id=>effects.push(id),
    search:async()=>[{url:'https://example.org'},{url:'https://example.com'}],
    ...override
  }
  const start=()=>agency(m,svc,{set(){}},()=>{})
  const agent=start()
  t.after(()=>m.db.close())
  await agent.handle({op:'connect'})
  await agent.handle(config)
  const tick=async()=>{
    const now=Date.now()
    t.mock.method(Date,'now',()=>now+61000)
    return agent.handle({op:'tick'})
  }
  return {agent,start,m,effects,tick}
}
test('automatic run verifies once and persists memory and cooldown after restart',async t=>{
  const {effects,tick,start,m}=await setup(t)
  const r=await tick()
  assert.equal(r.items[0].stage,'verified')
  assert.deepEqual(effects,[text,'42'])
  assert.match(m.state().events[0].text,/Publiqué/)
  const next=start()
  await next.handle({op:'tick'})
  assert.equal(effects.length,2)
  assert.equal((await next.handle({op:'status'})).items[0].remote,'42')
})
test('web overrides auto, review binds to the exact pending item',async t=>{
  const {agent,effects,tick}=await setup(t)
  await agent.handle({op:'key',key:'01234567890000'})
  await agent.handle({...config,web:true})
  const draft=(await tick()).items[0]
  assert.equal(draft.stage,'draft')
  assert.equal(draft.sources.length,2)
  await agent.handle({op:'approve',id:'stale'})
  assert.deepEqual(effects,[])
  await agent.handle({op:'approve',id:draft.id})
  assert.deepEqual(effects,[text,'42'])
})
test('preview never posts, even with auto enabled, emergency stop persists',async t=>{
  const {agent,effects,start}=await setup(t)
  await agent.handle({op:'pc',value:true})
  assert.equal(agent.pc(),true)
  assert.equal((await agent.handle({op:'preview'})).items[0].stage,'draft')
  await agent.handle({op:'stop'})
  const state=await start().handle({op:'status'})
  assert.equal(state.enabled||state.pc,false)
  assert.equal(state.mode,'draft')
  assert.deepEqual(effects,[])
})
test('emergency stop during planning cancels even a late model result',async t=>{
  let resume
  const {agent,effects,tick}=await setup(t,{think:()=>new Promise(r=>{resume=r})})
  const task=tick()
  await agent.handle({op:'stop'})
  resume({index:0})
  assert.equal((await task).items.length,0)
  assert.deepEqual(effects,[])
})
test('lost verification stays pending and never duplicates the post',async t=>{
  const {tick,start,effects}=await setup(t,{verify:async()=>{throw Error('offline')}})
  const row=(await tick()).items[0]
  assert.equal(row.stage,'sending')
  const next=start()
  await next.handle({op:'approve',id:row.id})
  await next.handle({op:'tick'})
  assert.deepEqual(effects,[text])
})
test('reject private output and unapproved topics',async t=>{
  const {tick,effects}=await setup(t,{think:async p=>p.startsWith('Elige')?{index:0}:{texto:'Mi teléfono es 123456789'}})
  assert.equal((await tick()).items.length,0)
  assert.deepEqual(effects,[])
})
test('only the selected Ollama model, two sites, refreshed X credentials, author verification',async t=>{
  const {m}=await setup(t)
  m.c.modelo='custom'
  let stored={client:'test',id:'5',refresh:'old',until:0}
  const net=async(url,o)=>{
    assert.equal(o.redirect,'error')
    if(url.endsWith('/tags'))return Response.json({models:[{name:'first',size:3},{name:'custom:latest',size:5}]})
    if(url.endsWith('/chat')){
      assert.equal(JSON.parse(o.body).model,'custom:latest')
      return Response.json({message:{content:'{"index":0}'}})
    }
    if(url.startsWith('https://api.search.brave.com/')){
      assert.equal(new URL(url).searchParams.get('q'),'foto')
      return Response.json({web:{results:['a.org','a.org','b.org'].map(x=>({url:'https://'+x,description:'detalle'}))}})
    }
    if(url.endsWith('/token'))return Response.json({access_token:'fresh',refresh_token:'new'})
    assert.equal(o.headers.Authorization,'Bearer fresh')
    if(o.method==='POST')return Response.json({data:{id:'99'}})
    return Response.json({data:{author_id:'5',text,id:'99'}})
  }
  const svc=services(m,net,null,{get:k=>k==='x'?stored:'key',set:(_,v)=>{stored=v}})
  const signal=new AbortController().signal
  assert.equal((await svc.think('idea',signal)).index,0)
  assert.equal((await svc.search('foto',signal)).length,2)
  assert.equal(await svc.post(text,signal),'99')
  assert.equal(stored.refresh,'new')
  await svc.verify('99',text,signal)
  await assert.rejects(svc.verify('99','otro',signal))
})

test('OAuth loopback checks state and PKCE with simulated X, credentials stay in vault',async t=>{
  const {createHash}=await import('node:crypto')
  const {m}=await setup(t)
  let challenge,stored
  const open=async url=>{
    const u=new URL(url)
    assert.equal(u.origin,'https://x.com')
    challenge=u.searchParams.get('code_challenge')
    const cb=u.searchParams.get('redirect_uri')
    const bad=await fetch(cb+'?code=bad&state=wrong')
    assert.equal(bad.status,403)
    await fetch(cb+'?code=correct&state='+u.searchParams.get('state'))
  }
  const net=async(url,o)=>{
    if(url.endsWith('users/me'))return Response.json({data:{username:'prueba',id:'5'}})
    assert.equal(o.body.get('code'),'correct')
    assert.equal(createHash('sha256').update(o.body.get('code_verifier')).digest('base64url'),challenge)
    return Response.json({access_token:'demo',refresh_token:'refresh'})
  }
  const svc=services(m,net,open,{set:(_,v)=>{stored=v}})
  assert.equal(await svc.connect('client01234',AbortSignal.timeout(4500)),'prueba')
  assert.equal(stored.refresh,'refresh')
})
test('manual search does not post, persist results, or expose chat history',async t=>{
  const {agent,effects}=await setup(t,{think:async()=>({resumen:'dos fuentes'})})
  const result=await agent.handle({op:'search',query:'musica'})
  assert.equal(result.research.summary,'dos fuentes')
  assert.equal((await agent.handle({op:'status'})).research,undefined)
  assert.equal(result.items.length,0)
  assert.deepEqual(effects,[])
})
test('draft mode, silent hours and blocked requests prevent unattended sending',async t=>{
  const {agent,m,effects,tick}=await setup(t)
  const h=new Date().getHours()
  m.c.desde=h
  m.c.hasta=(h+2)%24
  assert.equal((await tick()).items.length,0)
  await agent.handle({...config,mode:'draft'})
  const draft=(await agent.handle({op:'preview'})).items[0]
  await agent.handle({op:'approve',id:draft.id})
  assert.deepEqual(effects,[])
})
