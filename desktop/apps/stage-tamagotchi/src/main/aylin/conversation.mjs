// Keep user input intact. Bound the optional material in UTF-8 bytes, not guessed token counts.
import { splitSpeech } from '../../renderer/speech-parts.mjs'
export function selectModel(models,requested){
  const found=models.find(x=>x.name===requested||x.name===requested+':latest')
  if(found)return found
  return models.find(x=>/vision|[-.]vl(?:[-.:]|$)/i.test(x.name))??models[0]
}
const size=x=>Buffer.byteLength(JSON.stringify(x))
export function makeRequest(body,model,persona,level=0){
  const last=body.messages.at(-1)
  const all=body.messages.filter(m=>m.role!=='system'&&m.role!=='developer')
  if(!all.length||last!==all.at(-1))throw Error('Falta tu mensaje al final de la conversación.')
  const budget=[6300,2600,600][level]
  const system={role:'system',content:persona.slice(0,[2450,1150,380][level])}
  const kept=[last]
  let left=budget-size(system)-size(last)
  // Tool outputs have to travel with their complete request, never in isolation.
  let i=all.length-2
  if(last.role==='tool'){
    while(i>=0 && all[i].role!=='user')kept.unshift(all[i--])
    if(i>=0)kept.unshift(all[i--])
    left=0
  }
  for(;i>=1 && left>0 && kept.length<13;i-=2){
    const pair=[all[i-1],all[i]]
    if(pair[0].role!=='user'||pair[1].role!=='assistant'||pair.some(m=>typeof m.content!=='string'||m.tool_calls))break
    const bytes=size(pair)
    if(bytes>left)break
    kept.unshift(...pair)
    left-=bytes
  }
  const request={...body,model,messages:[system,...kept]}
  // Keep casual turns short. Leave technical answers, images and structured requests alone.
  if(last.role==='user' && typeof last.content==='string' && !body.tools?.length && !body.response_format
    && /^[¿¡ ]*(hola|oye|oe|buenas|buenos días|buenas noches|qué tal|cómo estás|estás ahí|volví|jaja+|uh)[?!. ]*$/iu.test(last.content)){
    const key='max_completion_tokens' in request?'max_completion_tokens':'max_tokens'
    request[key]=Math.min(request[key]??256,256)
  }
  const required=body.tool_choice && !['auto','none'].includes(body.tool_choice)
  if(!required && last.role==='user' && (level>0||size(body.tools??[])>2800)){
    delete request.tools
    delete request.tool_choice
    delete request.parallel_tool_calls
  }
  if(level>0){
    const key='max_completion_tokens' in request?'max_completion_tokens':'max_tokens'
    request[key]=Math.min(request[key]||512,level===1?512:256)
  }
  return request
}
export function errorText(raw){
  let value=raw
  for(let i=0;i<5;i++){
    if(typeof value==='string'){
      try{value=JSON.parse(value)}catch{break}
    }else if(value&&typeof value==='object')value=value.message??value.error
    else break
  }
  return typeof value==='string'?value.slice(0,500):'Ollama rechazó el mensaje.'
}
export const overflow=s=>/context length|context window|prompt (?:is )?too long|too many tokens|exceed.*context/i.test(s)

// Only completed literal sentences are queued. Never send reasoning or tool calls to speech.
export function reader(say,guard=false) {
  let line='',reply='',pending='',ended=false
  let stopped=false
  function looped(){
    return /(.{18,180}?)(?:\s*\1){2,}\s*$/iu.test(reply.slice(-650))&&!reply.includes('<think>')&&!reply.includes('```')
  }
  function accept(data){
    if(stopped||ended||!data||data==='[DONE]')return
    let choice
    try{choice=JSON.parse(data).choices?.[0]}catch{return}
    const text=choice?.delta?.content??choice?.message?.content
    if(typeof text!=='string'||reply.length>=100000)return
    reply+=text
    if(guard&&looped()){stopped=true;return}
    if(!say)return
    pending+=text
    if(pending.includes('<|'))return
    const {pieces,rest}=splitSpeech(pending)
    for(const piece of pieces)say(piece)
    pending=rest
  }
  return {
    looped,
    get stopped(){return stopped},
    feed(chunk){
      line+=chunk
      const lines=line.split('\n')
      line=lines.pop()
      for(const s of lines)if(s.startsWith('data:'))accept(s.slice(5).trim())
    },
    finish(raw){
      if(!ended){
        if(raw)accept(raw)
        else if(line.startsWith('data:'))accept(line.slice(5).trim())
        ended=true
        if(say)for(const part of splitSpeech(pending.replace(/<\|[\s\S]*?(?:\|>|$)/g,''),true).pieces)say(part)
      }
      if(stopped)return ''
      return reply.replace(/<think>[\s\S]*?(<\/think>|$)/gi,'').replace(/<\|.*?\|>/gs,'').trim()
    }
  }
}
