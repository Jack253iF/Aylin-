import {clean, local, publicStyle, socialPrompt} from './policy.mjs'

export function modelFor(models,wanted){
  const list=models.filter(m=>local(m)&&!/embed|rerank/i.test(m.name))
  return (!wanted||wanted==='auto'?list.find(m=>/[-.]vl/i.test(m.name))||list[0]:list.find(m=>m.name===wanted||m.name===wanted+':latest'))?.name
}

export function compactReply(raw){
  const text=clean(raw)
  const pieces=text.match(/[^.!?\n]+[.!?]*|[.!?]+/gu)||[]
  const out=[]
  for(const p of pieces){
    const part=p.trim()
    if(part.length>8&&part.toLowerCase()===out.at(-1)?.toLowerCase())continue
    if(part)out.push(part)
  }
  return out.join(' ').replace(/(.{12,80}?)\1{2,}/gu,'$1').trim()
}

export function textSession(bot,current,config,report){
  const histories=new Map(), seen=new Set(), queue=new Map()
  const session=new AbortController()
  let chain=Promise.resolve(), total=0
  function close(){session.abort();histories.clear();queue.clear()}
  async function handle(msg){
    if(!current()||msg.author.bot||msg.webhookId||msg.system||!msg.content)return
    const dm=msg.channel?.type===1
    if(!dm&&(!msg.guildId||!msg.mentions.users.has(bot.user.id)))return
    if(seen.has(msg.id))return
    seen.add(msg.id)
    if(seen.size>512)seen.delete(seen.values().next().value)
    const key=msg.channelId+':'+msg.author.id
    const text=msg.content.replace(/<@!?\d+>/g,'').trim().slice(0,900)
    const send=async value=>{
      if(!current()||session.signal.aborted)return
      try{
        if(!dm&&msg.channel.permissionsFor?.(bot.user)?.has('ReadMessageHistory')===false)await msg.channel.send(value)
        else await msg.reply(value)
        report(dm?'Última respuesta en privado.':'Última respuesta en un canal de texto.')}
      catch{report('Discord rechazó la respuesta. Verifica permisos y mensajes directos.');return false}
      return true
    }
    if(!text||/^ayuda$/i.test(text))return send('En privado puedes escribirme directamente. En un servidor, mencióname. Escribe «olvida» para eliminar el contexto de este chat.')
    if(/^olvida$/i.test(text)){
      histories.delete(key)
      queue.get(key)?.abort()
      queue.delete(key)
      return send('Borré nuestro contexto temporal de este canal. Los mensajes siguen en Discord.')
    }
    if(total>=8)return send('Tengo varios mensajes pendientes. Escríbeme en un momento.')
    if(!queue.has(key))queue.set(key,new AbortController())
    const task=queue.get(key)
    total++
    const work=async()=>{
      if(!current()||task.signal.aborted)return
      const signal=AbortSignal.any([task.signal,session.signal,AbortSignal.timeout(45000)])
      const api=async(path,payload)=>{
        const r=await fetch('http://127.0.0.1:11434/api/'+path,{signal,redirect:'error',...(payload?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}:{})})
        if(r.status===400&&payload?.think===false&&/think|reasoning/i.test(await r.text())){
          const {think,...retry}=payload
          return api(path,retry)
        }
        if(!r.ok)throw Error('Ollama HTTP '+r.status)
        return r.json()
      }
      try{
        void msg.channel.sendTyping().catch(()=>{})
        const c=config()
        const model=modelFor((await api('tags')).models,c.modelo)
        if(!model)return send('No encuentro el modelo local. Revisa Módulos → Modelo.')
        const previous=histories.get(key)
        const history=previous?.until>Date.now()?previous.messages:[]
        const turn={role:'user',content:text}
        const prompt=socialPrompt(c).replace('una llamada pública','un chat de texto').replace('No leas risas, emojis ni abreviaturas.','')+publicStyle(history,text)+' No repitas frases de turnos anteriores. No imites otros participantes.'
        let answer=''
        for(let attempt=0;attempt<2;attempt++){
          const messages=[{role:'system',content:prompt+(attempt?' Cambia el enfoque. Responde directamente al último detalle.':'')},...(attempt?history.slice(-2):history),turn]
          const body={model,stream:false,think:false,options:{num_predict:150,repeat_penalty:1.12},messages}
          const result=await api('chat',body)
          answer=compactReply(result.message?.content||'')
          if(answer&&(!history.some(m=>m.role==='assistant'&&m.content.toLowerCase()===answer.toLowerCase())||answer.length<15||/repite/i.test(text)))break
          answer=''
        }
        signal.throwIfAborted()
        if(!answer)return send('Me quedé en bucle. ¿Lo intentamos de otra forma?')
        if(await send(answer)&&!signal.aborted){
          histories.delete(key)
          histories.set(key,{until:Date.now()+1800000,messages:[...history,turn,{role:'assistant',content:answer}].slice(-8)})
          if(histories.size>128)histories.delete(histories.keys().next().value)
        }
      }catch(e){
        if(task.signal.aborted||session.signal.aborted)return
        await send('No pude responder con Ollama. Revisa el modelo y la conexión local.')
        report('Error de texto · '+(e.message.startsWith('Ollama HTTP')?e.message:'revisa Ollama o el tiempo de espera.'))
      }
    }
    chain=chain.then(work,work).finally(()=>{total--;if(!total)queue.clear()})
    return chain
  }
  return {handle,close}
}
