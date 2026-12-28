import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { Mind } from '../desktop/apps/stage-tamagotchi/src/main/aylin/mind.mjs'

test('actual idle loop makes a private note, respects pause and Discord, and later shares a different topic', async t=>{
  const dir=new URL('../desktop/apps/stage-tamagotchi/src/main/aylin/',import.meta.url)
  const m=new Mind()
  let now=new Date(2026,6,1,14).getTime(), connected=false, count=0
  const said=[]
  let idle=45
  t.mock.method(Date,'now',()=>now)
  t.mock.method(Math,'random',()=>0)
  t.mock.method(globalThis,'fetch',async (url,opts)=>{
    assert.ok(url.startsWith('http://127.0.0.1:11434/api/'))
    if(url.endsWith('tags'))return Response.json({models:[{name:'local',size:800}]})
    assert.ok(url.endsWith('chat'))
    assert.equal(JSON.parse(opts.body).stream,false)
    const drafts=['Un barco que viaja por los sueños','Sus velas atrapan las palabras más extrañas','He fundado una naviera para pasajeros dormidos.']
    drafts.push('Las estrellas cobran alquiler a las luciérnagas.','La luna recibe una factura atrasada.','La noche se declara en bancarrota.','Mi correo es prueba@example.com')
    count++
    return Response.json({message:{content:JSON.stringify({frase:drafts[count-3]??'Idea '+count})}})
  })
  // Run production scheduling logic with a deterministic clock and no Electron process.
  const raw=readFileSync(new URL('presence.ts',dir),'utf8')
  const code=stripTypeScriptTypes(raw)
    .replace(/^import .* from ['"](?:electron|@moeru[^'"]+|\.\.\/\.\.\/shared\/aylin)['"];?$/gm,'')
    .replaceAll('./episodes.mjs',new URL('episodes.mjs',dir).href)
    .replaceAll('./proxy.mjs',new URL('proxy.mjs',dir).href)
  const doubles=`
    export let tick, invoke
    const app={once(){}},powerMonitor={on(){},getSystemIdleTime:()=>getIdle()}
    const globalShortcut={register:()=>true},Notification={isSupported:()=>false}
    const setTimeout=()=>0,setInterval=fn=>{tick=fn;return 0}
    const defineInvokeHandler=(_,__,fn)=>{invoke=fn},createContext=()=>({}),ipcMain={},presence={}
  `
  const runtime=await import('data:text/javascript,'+encodeURIComponent(doubles+'\nexport let getIdle=()=>45; export function setIdle(f){getIdle=f}\n'+code))
  runtime.setIdle(()=>idle)
  m.settings({taller:false,ausente:false,autonomía:true,ideasPrivadas:true,intervalo:5,leerVoz:true,modelo:'local'})
  m.add('El telescopio',{temas:['telescopio']},'charla',now)
  runtime.setupPresence(m,text=>said.push(text),()=>connected)
  now+=360000
  runtime.tick(); await new Promise(resolve=>setImmediate(resolve))
  assert.equal(m.reflections()[0]?.shared,0)
  assert.deepEqual(said,[])
  m.settings({iniciativaLibre:true})
  m.add('La guitarra',{temas:['guitarra']},'charla',now)
  now+=360000
  connected=true
  runtime.tick(); await new Promise(resolve=>setImmediate(resolve))
  assert.equal(count,1)
  connected=false
  await runtime.invoke({op:'pause'})
  runtime.tick(); await new Promise(resolve=>setImmediate(resolve))
  assert.equal(count,1)
  await runtime.invoke({op:'pause'})
  now+=360000
  runtime.tick(); await new Promise(resolve=>setImmediate(resolve))
  assert.deepEqual(said,['Idea 2'])
  assert.equal(m.reflections()[0].topic,'guitarra')
  assert.equal(m.reflections()[0].shared,1)
  runtime.tick(); await new Promise(resolve=>setImmediate(resolve))
  assert.equal(count,2)
  m.settings({taller:true})
  for(let i=0;i<3;i++){
    now+=16*60000
    runtime.tick()
    await new Promise(resolve=>setImmediate(resolve))
    assert.equal(m.pieces()[0]?.step,i)
    if(i<2)assert.deepEqual(said,['Idea 2'])
  }
  assert.deepEqual(said,['Idea 2','He fundado una naviera para pasajeros dormidos.'])
  await runtime.invoke({op:'clearWorkshop'})
  assert.equal(m.pieces().length,0)
  idle=620
  now+=16*60000
  runtime.tick(); await new Promise(resolve=>setImmediate(resolve))
  assert.equal(count,5)
  m.settings({ausente:true})
  for(let i=0;i<3;i++){
    now+=16*60000
    runtime.tick(); await new Promise(resolve=>setImmediate(resolve))
    assert.equal(m.pieces()[0]?.step,i)
  }
  assert.equal(count,8)
  assert.equal(said.length,2)
  assert.match(m.prompt('sorpréndeme'),/bancarrota/)
  now+=16*60000
  runtime.tick(); await new Promise(resolve=>setImmediate(resolve))
  assert.equal(count,9)
  assert.equal(m.pieces().length,3)
  assert.equal(said.length,2)
  m.db.close()
})
