import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, copyFileSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createInterface } from 'node:readline'

// Run the real bridge in an isolated subprocess. Substitute transport and audio only.
test('offline Discord session handles consent, free mode, interruptions and removal', {timeout:15000}, async()=>{
  const dir=mkdtempSync(join(tmpdir(),'aylin-bot-'))
  for(const file of ['bridge.mjs','discord-text.mjs','policy.mjs','social-memory.mjs'])
    copyFileSync(new URL('../companion/'+file,import.meta.url),join(dir,file))
  const harness=`
import { EventEmitter } from 'node:events'
import { registerHooks } from 'node:module'
import { PassThrough, Readable } from 'node:stream'
const channel={id:'234',type:2,joinable:true,speakable:true,name:'Prueba',guild:{id:'123',name:'Test'},members:new Map([['456',{user:{bot:false}}]]),permissionsFor:()=>({has:()=>true}),send:async()=>{}}
const message=(content)=>({author:{id:'456'},channelId:'234',mentions:{users:new Set(['789'])},content,reply:async msg=>console.log(JSON.stringify({reply:msg}))})
globalThis.Client=class extends EventEmitter{
  constructor(){super();this.user={id:'789',username:'test'};this.application={fetch:async()=>({owner:{id:'456'}})};this.channels={cache:new Map([['234',channel]])};globalThis.bot=this}
  isReady(){return true}
  login(){this.emit('clientReady');return Promise.resolve()}
  destroy(){}
}
const speaker=Object.assign(new EventEmitter(),{users:new Map()})
let utterance='', recording=false
globalThis.fakeVoice={
  EndBehaviorType:{AfterSilence:1},VoiceConnectionStatus:{Disconnected:'off',Ready:'ready'}, StreamType:{Raw:'raw'},
  joinVoiceChannel:()=>Object.assign(new EventEmitter(),{state:{status:'ready'},destroy(){},subscribe(){},receiver:{speaking:speaker,subscriptions:new Map(),subscribe:()=>Readable.from(Array.from({length:12},()=>Buffer.alloc(4)))}}),
  entersState:async()=>{},createAudioPlayer:()=>Object.assign(new EventEmitter(),{play(){},stop(){},state:{status:'idle'}}),createAudioResource:()=>({})
}
globalThis.worker=()=>{
  const w=Object.assign(new EventEmitter(),{stdin:new PassThrough(),stdout:new PassThrough(),kill(){}})
  w.stdin.on('data',line=>{const q=JSON.parse(line);if(recording&&q.op==='pcm'){recording=false;console.log(JSON.stringify({reply:q.text}))}if(q.id)w.stdout.write(JSON.stringify({id:q.id,result:q.op==='hear'?utterance:'AA=='})+'\\n')})
  return w
}
globalThis.fetch=async (url,init)=>{
  if(url.endsWith('/tags'))return Response.json({models:[{name:'local',size:1100}]})
  if(!url.endsWith('/chat'))throw Error('unexpected route')
  const messages=JSON.parse(init.body).messages
  if(messages.at(-1).content==='Aylin, cuéntame algo')return Response.json({message:{content:'¿Quieres que siga?'}})
  if(messages.at(-1).content==='Sí, claro')return Response.json({message:{content:'Entonces seguimos.'}})
  if(messages.at(-1).content==='demora'){
    setImmediate(()=>globalThis.bot.emit('messageCreate',message('silencio absoluto')))
    await new Promise((resolve,reject)=>{
      const timer=setTimeout(resolve,300)
      init.signal.addEventListener('abort',()=>{
        clearTimeout(timer)
        console.log(JSON.stringify({reply:'cancelled'}))
        reject(Error('cancelled'))
      },{once:true})
    })
  }
  return Response.json({message:{content:['prefiero el jazz','ascensor cósmico','aprender piano'].every(x=>messages[0].content.includes(x))?'con memoria':'sin memoria'}})
}
const sources={
  'opusscript':'export default class Opus {static Application={VOIP:1}; decode(){return Buffer.alloc(3840)} delete(){} }',
  'discord.js':'export const Client=globalThis.Client, GatewayIntentBits={}, Partials={Channel:1}',
  '@discordjs/voice':'export const { EndBehaviorType,VoiceConnectionStatus,StreamType,joinVoiceChannel,entersState,createAudioPlayer,createAudioResource }=globalThis.fakeVoice',
  'node:child_process':'export const spawn=globalThis.worker'
}
registerHooks({resolve(name,ctx,next){if(Object.hasOwn(sources,name))return {shortCircuit:true,url:'data:text/javascript,'+encodeURIComponent(sources[name])};return next(name,ctx)}})
process.stdin.on('data',line=>{const q=JSON.parse(line);if(q.utterance){utterance=q.utterance;recording=true;speaker.emit('start','456')}else if(q.dm)globalThis.bot.emit('messageCreate',{...message(q.dm),channelId:'333',id:'dm1',mentions:{users:new Set()},channel:{type:1,sendTyping:async()=>{}}})
else if(q.guild)globalThis.bot.emit('messageCreate',{...message(q.guild),channelId:'334',id:'m1',guildId:'123',channel:{type:0,sendTyping:async()=>{}}})
else if(q.simulate)globalThis.bot.emit('messageCreate',message(q.simulate))})
await import('./bridge.mjs')
`
  writeFileSync(join(dir,'run.mjs'),harness)
  const child=spawn(process.execPath,['run.mjs'],{cwd:dir,stdio:['pipe','pipe','inherit']})
  const watchdog=setTimeout(()=>child.kill(),12000)
  const lines=createInterface({input:child.stdout})[Symbol.asyncIterator]()
  let id=0
  async function ask(q){
    child.stdin.write(JSON.stringify({...q,id:++id})+'\n')
    let reply
    for(let i=0;i<2;i++){
      const line=await lines.next()
      assert.ok(!line.done)
      const packet=JSON.parse(line.value)
      assert.equal(packet.error,undefined)
      if(packet.reply)reply=packet.reply
      if(!q.dm&&!q.guild&&!q.simulate&&!q.utterance)return packet.result
    }
    return reply
  }
  try {
    const login=await ask({op:'login',token:'fake',settings:{libre:true,velocidad:100,modelo:'local',rasgos:{humor:50}}})
    assert.equal(login.bot,'789')
    assert.equal(await ask({op:'state',dm:'Hola'}),'sin memoria')
    assert.equal(await ask({op:'state',guild:'<@789> Hola'}),'sin memoria')
    assert.equal((await ask({op:'join',channel:'234'})).joined,true)
    assert.match(await ask({op:'state',simulate:'libre'}),/libre activa/)
    assert.equal(await ask({op:'state',utterance:'Aylin, cuéntame algo'}),'¿Quieres que siga?')
    assert.equal(await ask({op:'state',utterance:'Sí, claro'}),'Entonces seguimos.')
    assert.match(await ask({op:'state',simulate:'recuerda público prefiero el jazz'}),/30 días/)
    assert.match(await ask({op:'state',simulate:'recuerda público broma: ascensor cósmico'}),/tipo broma/)
    assert.match(await ask({op:'state',simulate:'recuerda público plan: aprender piano'}),/tipo plan/)
    assert.equal(await ask({op:'state',simulate:'mi música'}),'con memoria')
    assert.match(await ask({op:'state',simulate:'olvida'}),/Borré/)
    assert.equal(await ask({op:'state',simulate:'mi música'}),'sin memoria')
    assert.equal(await ask({op:'state',simulate:'demora'}),'cancelled')
    assert.match(await ask({op:'state',simulate:'escuchar'}),/Listo/)
    assert.match(await ask({op:'state',simulate:'parar'}),/Dejé/)
    assert.equal((await ask({op:'leave'})).joined,false)
  }finally{
    clearTimeout(watchdog)
    child.stdin.end()
    if(child.exitCode===null)await once(child,'exit')
    rmSync(dir,{recursive:true,force:true})
  }
})
