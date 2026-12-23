import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { Readable } from 'node:stream'
import { join } from 'node:path'
import { stopRequest, cadence, phrases, clean, decide, local, socialPrompt } from './policy.mjs'
const send = data => process.stdout.write(JSON.stringify(data)+'\n')
let outputTurn=0, speechEpoch=0, worker, seq=0, client, conn, player, selected, owner, voice, settings, mode, generation=0, busy=false, status='Sin conexión', ticket=''
const pending=new Map(), consent=new Set(), histories=new Map()
function audio(op,data) {
  if(!worker){
    const w=worker=spawn(join(import.meta.dirname,'env','Scripts','python.exe'),['-u','-X','utf8','voice.py'],{cwd:import.meta.dirname,windowsHide:true,stdio:['pipe','pipe','ignore']})
    const stop=()=>{if(worker!==w)return;worker=null;for(const p of pending.values())p.reject(Error('Voz local no disponible. Revisa la instalación de Python y Piper.'));pending.clear()}
    w.on('error',stop);w.on('exit',stop);w.stdin.on('error',stop)
    createInterface({input:w.stdout}).on('line',line=>{
      try {const q=JSON.parse(line), p=pending.get(q.id);pending.delete(q.id);if(p)q.error?p.reject(Error(q.error)):p.resolve(q.result)}catch{}
    })
  }
  const id=++seq
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{pending.delete(id);reject(Error('La voz tardó demasiado.'));worker?.kill()},60000)
    pending.set(id,{resolve:v=>{clearTimeout(timer);resolve(v)},reject:e=>{clearTimeout(timer);reject(e)}})
    worker.stdin.write(JSON.stringify({id,op,natural:settings.natural,speed:cadence(data.text || "",settings.velocidad),speaker:settings.locutor,...data})+'\n')
  })
}
function leave(){
  generation++; ticket='';consent.clear();histories.clear();player?.stop();player=null
  const old=conn;conn=null;if(old && old.state.status!=='destroyed')old.destroy()
  status=client?'Fuera de la llamada':'Sin conexión'
}
function disconnect(){leave();client?.destroy();client=null;selected=null;status='Sin conexión'}
async function response(text,user,requireConsent=false){
  const model=settings.modelo
  const get=async(path,init={})=>{
    const r=await fetch('http://127.0.0.1:11434/api/'+path,{redirect:'error',signal:AbortSignal.timeout(45000),...init})
    if(!r.ok)throw Error('Ollama no pudo responder.')
    return r.json()
  }
  if(!(await get('tags')).models.some(m=>local(m)&&m.name===model))throw Error('Elige un modelo local para Discord.')
  const epoch=generation, history=histories.get(user)||[], turn={role:'user',content:text.slice(0,900)}
  const result=await get('chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model,stream:false,think:false,options:{num_predict:130},messages:[{role:'system',content:socialPrompt(settings)},...history,turn]})})
  const answer=clean(result.message.content)
  if(answer&&epoch===generation&&selected?.members.has(user)&&(!requireConsent||consent.has(user)))histories.set(user,[...history,turn,{role:'assistant',content:answer}].slice(-6))
  return answer
}
async function speak(text,g,user){
  const turn=outputTurn
  const pcm=await audio('pcm',{text})
  if(g!==generation||!conn||turn!==outputTurn||(user&&!consent.has(user)))return
  player.play(voice.createAudioResource(Readable.from([Buffer.from(pcm,'base64')]),{inputType:voice.StreamType.Raw}))
}
async function listen(user,g){
  if(!consent.has(user)||busy||!player||!conn||g!==generation)return
  if(conn.receiver.subscriptions.has(user))return
  const stream=conn.receiver.subscribe(user,{end:{behavior:voice.EndBehaviorType.AfterSilence,duration:650}})
  const Opus=(await import('opusscript')).default
  const dec=new Opus(48000,2,Opus.Application.VOIP)
  const chunks=[];let size=0
  try{
    for await(const packet of stream){
      if(g!==generation||!consent.has(user))return
      const frame=dec.decode(packet), mono=Buffer.alloc(Math.floor(frame.length/12)*2)
      for(let i=0;i<mono.length;i+=2)mono.writeInt16LE(Math.round((frame.readInt16LE(i*6)+frame.readInt16LE(i*6+4)+frame.readInt16LE(i*6+8))/3),i)
      chunks.push(mono);size+=mono.length;if(size>480000)break
    }
  }finally{dec.delete()}
  if(size<12000||busy||g!==generation||!consent.has(user))return
  busy=true
  try{
    const text=await audio('hear',{audio:Buffer.concat(chunks).toString('base64')})
    if(g!==generation||!consent.has(user)||!/(aylin|ailin|aylín|ailín|eileen|a[iy]len)/i.test(text))return
    outputTurn++
    player?.stop(true)
    if (stopRequest(text)) return
    const answer=await response(text,user,true)
    if(answer&&g===generation&&consent.has(user))await speak(answer,g,user)
  }finally{busy=false}
}
function fail(){status='Falló el audio o el modelo. Comprueba la voz, el modelo y los permisos de Discord.'}
async function enter(){
  if(!selected||conn)return
  const ch=selected,g=++generation
  status='Conectando…'
  const c=conn=voice.joinVoiceChannel({channelId:ch.id,guildId:ch.guild.id,adapterCreator:ch.guild.voiceAdapterCreator,selfDeaf:false,selfMute:false})
  c.on('error',()=>{if(conn===c){leave();fail()}})
  c.on(voice.VoiceConnectionStatus.Disconnected,()=>{if(conn===c)leave()})
  try{
    await voice.entersState(c,voice.VoiceConnectionStatus.Ready,20000)
    if(g!==generation)return
    player=voice.createAudioPlayer();player.on('error',fail);c.subscribe(player)
    c.receiver.speaking.on('start',id=>{if(g===generation)void listen(id,g).catch(fail)})
    status='En '+ch.name
    await ch.send({content:'Soy Aylin, un bot de voz. Para conversar, escribe @Aylin escuchar mencionándome y luego di «Aylin». Transcribo tu voz en el PC local. Usa @Aylin silencio para cortar la voz y @Aylin parar para retirarte. No guardo audio.',allowedMentions:{parse:[]}})
    if(g===generation)await speak('¡Hola! Soy Aylin, el bot de voz. Les dejé en el chat cómo hablar conmigo.',g)
  }catch{if(g===generation){leave();fail()}}
}
function arrival(){
  if(!selected||conn)return
  const action=decide(mode,selected.id,selected.members.has(owner),selected.id,selected.members.some(m=>m.id!==owner&&!m.user.bot))
  if(action==='join')void enter().catch(fail)
  if(action==='ask'&&!ticket){ticket=String(++seq);send({ask:selected.name,ticket})}
}
async function login(token){
  disconnect()
  const {Client,GatewayIntentBits:I}=await import('discord.js')
  voice=await import('@discordjs/voice')
  const bot=client=new Client({intents:[I.Guilds,I.GuildVoiceStates,I.GuildMessages],allowedMentions:{parse:[],repliedUser:false}})
  bot.on('error',fail)
  bot.on('voiceStateUpdate',(before,after)=>{
    if(client!==bot||!selected||after.guild.id!==selected.guild.id||before.channelId===after.channelId)return
    if(before.channelId===selected.id){
      consent.delete(after.id)
      histories.delete(after.id)
      conn?.receiver.subscriptions.get(after.id)?.destroy()
      if(after.id===owner){leave();return}
    }
    if(after.channelId===selected.id)arrival()
    if(conn&&!selected.members.some(m=>!m.user.bot))leave()
  })
  bot.on('messageCreate',async msg=>{
    if(client!==bot||msg.author.bot||!conn||msg.channelId!==selected?.id||!msg.mentions.users.has(bot.user.id)||!selected.members.has(msg.author.id))return
    const text=msg.content.replace(/<@!?\d+>/g,'').trim(),user=msg.author.id,g=generation
    try{
      if(/^silencio$/i.test(text)){outputTurn++;player?.stop(true);return}
      if(/^parar$/i.test(text)){conn.receiver.subscriptions.get(user)?.destroy();consent.delete(user);histories.delete(user);return await msg.reply('Dejé de escuchar tu voz.')}
      if(/^escuchar$/i.test(text)){consent.add(user);return await msg.reply('Listo. Di «Aylin» antes de tu pregunta.')}
      if(!text||busy)return
      busy=true
      try{const a=await response(text,user);if(a&&g===generation){await msg.reply(a);await speak(a,g)}}finally{busy=false}
    }catch{fail()}
  })
  const ready=new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error()),25000);bot.once('clientReady',()=>{clearTimeout(t);resolve()});bot.login(token).catch(reject)})
  try{await ready}catch{if(client===bot)disconnect();throw Error('No pude conectar. Revisa el token de bot y el acceso a Internet.')}
  if(bot!==client)return
  const app=await bot.application.fetch()
  owner=app.owner?.ownerId??app.owner?.id
  status='Conectada como '+bot.user.username
}
function snapshot(){
  return {status,joined:!!conn,selected:selected?.id||'',bot:client?.user?.id||'',channels:client?.isReady()?Array.from(client.channels.cache.values()).filter(c=>c.type===2&&c.joinable&&c.speakable&&c.permissionsFor(client.user)?.has('SendMessages')).map(c=>({id:c.id,name:c.guild.name+' / '+c.name})):[]}
}
async function run(q){
  if(q.settings)settings={...settings,...q.settings}
  switch(q.op){
    case 'interrupt':
      speechEpoch++
      worker?.stdin.write(JSON.stringify({op:'interrupt'})+'\n')
      break
    case 'say': {
      const epoch=speechEpoch
      const text=clean(q.text)
      if(!text)return ''
      for (const piece of phrases(text)) {
        if(epoch!==speechEpoch)break
        await audio('say',{text:piece})
      }
      return 'Listo'
    }
    case 'login':await login(q.token);break
    case 'join':
    case 'watch':{
      const ch=client?.channels.cache.get(q.channel)
      if(!ch||!snapshot().channels.some(x=>x.id===ch.id))throw Error('Elige un canal de voz con permisos para hablar y escribir.')
      leave();selected=ch;mode=q.op==='join'?'manual':q.mode
      if(q.op==='join')await enter();else{status='Pendiente de tu llegada a '+ch.name;arrival()}
      break
    }
    case 'answer':if(ticket&&q.ticket===ticket){ticket='';if(q.yes&&selected?.members.has(owner))await enter()}break
    case 'leave':leave();selected=null;mode='manual';break
    case 'off':disconnect();break
  }
  return snapshot()
}
const lines=createInterface({input:process.stdin})
lines.on('line',s=>{const q=JSON.parse(s);run(q).then(result=>send({id:q.id,result})).catch(e=>send({id:q.id,error:q.op==='login'?'Revisa el token de bot y la conexión a Discord.':e.message}))})
lines.on('close',()=>{disconnect();worker?.kill();process.exit()})
