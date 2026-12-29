import test from 'node:test'
import assert from 'node:assert/strict'
import {textSession,modelFor,compactReply} from '../companion/discord-text.mjs'
import {desktopIntent} from '../desktop/apps/stage-tamagotchi/src/main/aylin/desktop-intent.mjs'
import {reader} from '../desktop/apps/stage-tamagotchi/src/main/aylin/conversation.mjs'
test('no cloud fallback, aliases and auto work',()=>{
  const list=[{name:'bad-cloud',size:20},{name:'embed',size:10},{name:'q:latest',size:3}]
  assert.equal(modelFor(list,'q'),'q:latest')
  assert.equal(modelFor(list,'auto'),'q:latest')
  assert.equal(modelFor(list,'missing'),undefined)
})
test('duplicate events, private context, guild isolation and reset',async t=>{
  const calls=[],answers=[]
  t.mock.method(globalThis,'fetch',async(url,init)=>{
    if(url.endsWith('/tags'))return Response.json({models:[{name:'abc',size:10}]})
    assert.ok(url.endsWith('/chat'))
    calls.push(JSON.parse(init.body))
    return Response.json({message:{content:'Texto de respuesta número '+calls.length}})
  })
  const session=textSession({user:{id:'bot'}},()=>true,()=>({modelo:'auto',rasgos:{humor:40}}),()=>{})
  const dm={id:'1',channel:{type:1,sendTyping:async()=>{}},channelId:'dm',author:{id:'a'},content:'color azul',reply:async s=>answers.push(s)}
  await Promise.all([session.handle(dm),session.handle(dm)])
  assert.equal(answers.length,1)
  await session.handle({...dm,id:'2',content:'¿cuál?'})
  assert.equal(calls[1].messages[1].content,'color azul')
  const guild={...dm,id:'3',guildId:'g',channelId:'c',channel:{...dm.channel,type:0},mentions:{users:new Set()},content:'hola'}
  await session.handle(guild)
  assert.equal(calls.length,2)
  await session.handle({...guild,id:'4',mentions:{users:new Set(['bot'])}})
  assert.equal(calls[2].messages.length,2)
  await session.handle({...dm,id:'5',content:'olvida'})
  await session.handle({...dm,id:'6'})
  assert.equal(calls[3].messages.length,2)
  session.close()
})
test('natural commands for tabs and multi-step controls',()=>{
  assert.equal(desktopIntent('Aylin, usa la computadora y abre pestañas',true).goal,'/tabs 2 navegador')
  assert.equal(desktopIntent('abre tres pestañas en Chrome').goal,'/tabs 3 chrome')
  assert.equal(desktopIntent('abre una pestaña nueva').goal,'/tabs 1 navegador')
  assert.equal(desktopIntent('abre el navegador').goal,'/tabs 1 navegador')
  assert.equal(desktopIntent('no abras el navegador'),undefined)
  assert.equal(desktopIntent('abre 45 pestañas'),undefined)
  assert.equal(desktopIntent('usa mi PC para conservar los cambios',true).goal,'/pc conservar los cambios')
})
test('reply and streaming repetition guards',()=>{
  assert.equal(compactReply('Eso me gusta. Eso me gusta.'),'Eso me gusta.')
  const r=reader(undefined,true)
  for(let i=0;i<3;i++)r.feed('data: '+JSON.stringify({choices:[{delta:{content:'Otra vez la misma frase. '}}]})+'\n\n')
  assert.equal(r.looped(),true)
  assert.equal(r.stopped,true)
  assert.equal(r.finish(),'')
})
