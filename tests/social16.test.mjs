import test from 'node:test'
import assert from 'node:assert/strict'
import {textSession,compactReply,repeated} from '../companion/discord-text.mjs'
import {FriendProfiles,PublicNotes} from '../companion/social-memory.mjs'

function setup(t,reply){
  const store=new PublicNotes()
  const friends=new FriendProfiles(store.db)
  const prompts=[],sent=[]
  t.after(()=>store.close())
  t.mock.method(globalThis,'fetch',async(url,opts)=>{
    if(url.endsWith('/tags'))return Response.json({models:[{name:'local',size:1}]})
    assert.ok(url.endsWith('/chat'))
    prompts.push(JSON.parse(opts.body).messages)
    return Response.json({message:{content:await reply(prompts.length)}})
  })
  const session=textSession({user:{id:'1'}},()=>true,()=>({textoLibre:true,modelo:'local',rasgos:{humor:50}}),()=>{},()=>({store,friends}))
  session.select('2')
  let id=0
  const send=(content,direct=true,user='3',channelId='2')=>session.handle({id:String(++id),channelId,guildId:'6',
    channel:{type:0,sendTyping:async()=>{}},content,mentions:{users:new Set(direct?['1']:[])},author:{id:user},reply:async s=>{sent.push(s)}})
  return {send,session,prompts,sent,friends,store}
}
test('only volunteers, selected channel, model abstention and cooldown',async t=>{
  const {send,prompts,sent,session}=setup(t,()=> 'PASO')
  await send('¿Quién está?',false)
  await send('participar')
  await send('¿Quién está?',false,'4')
  await send('¿Quién está?',false,'3','9')
  assert.equal(prompts.length,0)
  await send('¿Quién está?',false)
  await send('¿Sigues ahí?',false)
  assert.equal(prompts.length,1)
  assert.equal(sent.length,1)
  session.select('9')
  await send('¿Quién está?',false,'3','9')
  assert.equal(prompts.length,1)
})
test('individual profiles and explicit notes are scoped, erasable and time limited',async t=>{
  const {send,prompts,friends,store}=setup(t,n=>'Respuesta '+n)
  await send('personalizar')
  await send('recuerda broma: campeón del sofá')
  await send('sin bromas')
  await send('qué tal',true,'4')
  await send('qué tal')
  assert.match(prompts[2][0].content,/Sin bromas/)
  assert.match(prompts[2][0].content,/campeón del sofá/)
  assert.doesNotMatch(prompts[1][0].content,/campeón del sofá|Sin bromas/)
  const scope=store.scope('1','2','3')
  assert.equal(friends.read(scope).turns,2)
  await send('olvida')
  assert.equal(friends.read(scope),null)
  assert.deepEqual(store.profile(scope),{})
  friends.update(scope,'hola',true,100)
  assert.equal(friends.read(scope,31*86400000),null)
})
test('silence blocks an already pending spontaneous reply',async t=>{
  let release,start
  const started=new Promise(resolve=>{start=resolve})
  const {send,sent}=setup(t,()=>new Promise(r=>{release=r;start()}))
  await send('participar')
  const pending=send('¿Alguien sabe?',false)
  await started
  await send('silencio')
  release('respuesta tardía')
  await pending
  assert.ok(!sent.includes('respuesta tardía'))
})
test('rephrases duplicates once then stays quiet, preserving numbers',async t=>{
  const {send,prompts,sent}=setup(t,()=> 'Igual que antes!')
  await send('Hola')
  await send('Otra pregunta')
  assert.equal(prompts.length,3)
  assert.equal(sent.length,1)
  assert.ok(repeated('¿Cómo estás?','como estas'))
  assert.equal(compactReply('Cuesta 12.50 soles. Cuesta 12.50 soles.'),'Cuesta 12.50 soles.')
})

import {echoes,uniqueStream} from '../desktop/apps/stage-tamagotchi/src/main/aylin/no-echo.mjs'
test('a previous answer is withheld from chat and speech, with only one retry',async()=>{
  const prior=echoes([{role:'assistant',content:'¿Qué te parece esta idea?'}])
  const packet=text=>Buffer.from('data: '+JSON.stringify({choices:[{delta:{content:text}}]})+'\n\ndata: [DONE]\n\n')
  const orig=packet('Que te parece esta idea!')
  let attempts=0,output=''
  for await(const part of uniqueStream([orig.subarray(0,17),orig.subarray(17)],prior,async()=>{attempts++;return [packet('Se me ocurre otra cosa.')] }))output+=part
  assert.equal(attempts,1)
  assert.match(output,/otra cosa/)
  assert.doesNotMatch(output,/esta idea/)
})
test('split unicode and non-duplicate responses survive the stream intact',async()=>{
  const raw=Buffer.from('data: {"choices":[{"delta":{"content":"¿Por qué? 🌎"}}]}\n\ndata: [DONE]\n\n')
  const output=[]
  for await(const part of uniqueStream(Array.from(raw,x=>Buffer.from([x])),['otra respuesta larga'],()=>assert.fail()))output.push(part)
  assert.deepEqual(Buffer.concat(output),raw)
})
