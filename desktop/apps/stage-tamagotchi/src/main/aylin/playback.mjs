import { spoken } from '../../../../../../companion/policy.mjs'
// One queue per desktop. A new reply invalidates every queued part of the previous one.
export function playback(config,local,windows,stop,report){
  let generation=0, queue=Promise.resolve(), active=false
  const cancel=()=>{
    generation++
    active=false
    stop()
  }
  function begin(test=false){
    cancel()
    const id=generation
    let failed=false
    let preferred=config().vozWindows?'Windows':config().vozQwen?'Qwen':config().vozNatural?'Kokoro':'Piper'
    let warning=''
    return text=>{
      queue=queue.then(async()=>{
        if(failed||generation!==id||(!test&&!config().leerVoz))return
        const line=spoken(text.replace(/https?:\/\/\S+|[*_`#]/g,'').trim())
        if(!line)return
        const order=preferred==='Qwen'?['Qwen',...(config().vozNatural?['Kokoro']:[]),'Piper','Windows']:preferred==='Kokoro'?['Kokoro','Piper','Windows']:preferred==='Piper'?['Piper','Windows']:['Windows']
        active=true
        try{
          for(const engine of order){
            if(generation!==id)return
            report('Reproduciendo con '+engine+'…')
            try{
              if(engine==='Windows')await windows(line)
              else await local(line,engine==='Kokoro',engine==='Qwen')
              if(generation!==id)return
              preferred=engine
              report('Reproducción terminada · '+engine+warning)
              return
            }catch(e){
              if(generation!==id)return
              warning+=' · '+engine+': '+String(e?.message||'error').slice(0,155)
            }
          }
          failed=true
          report('No se pudo reproducir'+warning)
        }finally{if(generation===id)active=false}
      }).catch(()=>{active=false;report('Error de lectura. Comprueba la instalación de voz.')})
      return queue
    }
  }
  return {begin,cancel,active:()=>active}
}
