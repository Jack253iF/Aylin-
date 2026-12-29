// Hold only continuations that could be a repeated answer. Preserve the original SSE
// events (including roles, usage, reasoning and finish reasons) on the normal path.
const norm=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim()
export function echoes(messages){
  return messages.filter(x=>x.role==='assistant'&&typeof x.content==='string')
    .slice(-3).map(x=>norm(x.content)).filter(x=>x.length>=12&&x.length<=500)
}
export async function* uniqueStream(body,prior,retry){
  let first=true
  while(true){
    const decoder=new TextDecoder()
    let buf='',held='',content='',watch=prior.length>0,again=false
    for await(const part of body){
      if(!watch){yield part;continue}
      const chunk=decoder.decode(part,{stream:true})
      held+=chunk
      buf+=chunk
      const lines=buf.split('\n')
      buf=lines.pop()
      let done=false
      for(const line of lines){
        if(!line.startsWith('data:'))continue
        const raw=line.slice(5).trim()
        if(raw==='[DONE]'){done=true;continue}
        try{
          const c=JSON.parse(raw).choices?.[0]
          if(c?.delta?.tool_calls)watch=false
          if(c?.finish_reason)done=true
          content+=c?.delta?.content||''
        }catch{watch=false}
      }
      const value=norm(content)
      if(done&&watch&&prior.includes(value)){again=true;break}
      if(!watch||done||held.length>64000||!prior.some(x=>x.startsWith(value))){
        watch=false
        yield Buffer.from(held+decoder.decode())
        held=''
      }
    }
    if(!again&&(!watch||!prior.includes(norm(content)))){
      if(held)yield Buffer.from(held+decoder.decode())
      return
    }
    if(!first)throw Error('El modelo volvió a repetir la misma respuesta. Prueba otro modelo o reinicia el hilo.')
    first=false
    body=await retry()
  }
}
