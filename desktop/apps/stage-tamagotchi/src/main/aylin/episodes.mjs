const norm = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')
const stop = new Set('para este esta esto hemos como donde sobre ahora quieres quiero cuando mucho algo tengo porque pero tambien desde hacer puedes ayer antes recuerda gracias contigo hablar conversamos'.split(' '))
const terms = s => new Set((norm(s).match(/[a-z0-9]{4,}/g)||[]).filter(w=>!stop.has(w)).map(w=>w.replace(/(es|s)$/,'')))
export function readTone(text) {
  const s=norm(text)
  if (/necesito silencio|no me interrumpas|quiero estar solo|dejame tranquilo/.test(s)) return 'silencio'
  if (/no estoy triste|no estoy preocupado|ya estoy bien|ya se soluciono|lo consegui|lo logre|por fin funciona|salio bien|me salio/.test(s)) return 'alivio'
  if (/estoy triste|me siento mal|fallecio|tengo miedo|me preocupa|estoy agobiado|estoy cansado|estoy agotado|estoy nervioso|me da ansiedad/.test(s)) return 'apoyo'
  if (/me da rabia|estoy frustrado|estoy frustrada|que fastidio|me molesta|no funciona y me desespera/.test(s)) return 'frustracion'
  if (/tengo curiosidad|me interesa|que interesante|quiero saber|me pregunto si/.test(s)) return 'curiosidad'
  if (/sin bromas|en serio|no me hagas bromas|no bromees/.test(s)) return 'seriedad'
  if (/te equivocaste|eso es falso|no inventes|no es cierto/.test(s)) return 'corrección'
  if (/jaja|xd\b|hazme reir|bromea conmigo/.test(s)) return 'juego'
  if (/estoy feliz|estoy contento|estoy contenta|me alegra|que emocion|lo logramos|salio perfecto/.test(s)) return 'celebracion'
  return 'neutral'
}
export function toneDelta(tone) {
  return ({apoyo:{calma:.55,energía:-.4,alegría:-.35},alivio:{calma:.8,alegría:.7,frustración:-.7},frustracion:{calma:-.35,energía:-.2,frustración:.65},curiosidad:{curiosidad:.55,energía:.12},celebracion:{alegría:.65,energía:.3,confianza:.15},juego:{alegría:.45,energía:.35},corrección:{calma:.3,curiosidad:.4}})[tone]||{}
}
export function style(text,events,now) {
  let tone=readTone(text)
  if(tone==='neutral') tone=events.find(e=>now-e.t<1800000&&e.tone&&e.tone!=='neutral')?.tone
  return ({apoyo:'Escucha primero. Responde con tacto, sin bromas ni diagnósticos. Evita aconsejar por rutina.',frustracion:'Reconoce el obstáculo concreto. Mantén la calma y no conviertas la frustración en un conflicto personal.',curiosidad:'Sigue la curiosidad con una observación concreta. No inventes datos.',celebracion:'Comparte el entusiasmo con moderación y reconoce lo que salió bien.',silencio:'Sé breve. No añadas preguntas ni bromas.',seriedad:'Contesta directamente, sin bromas.',corrección:'Revisa lo anterior y corrige solo el error comprobable. No le des la razón automáticamente.',alivio:'Reconoce el cambio con alegría moderada. No des por hecho qué se resolvió.',juego:'Puedes seguir la broma con ingenio si el mensaje actual lo admite.'})[tone]||''
}
export function episodes(events) {
  const groups=[]
  for(const e of events){
    if(e.kind==='entorno')continue
    const last=groups.at(-1)
    if(!last||last.start-e.t>2700000||new Date(last.start).toDateString()!==new Date(e.t).toDateString())
      groups.push({start:e.t,end:e.t,items:[]})
    const g=groups.at(-1)
    g.start=e.t;g.items.push(e)
  }
  return groups.map(g=>{
    const anchor=[...g.items].sort((a,b)=>importance(b)-importance(a))[0]
    return {start:g.start,end:g.end,count:g.items.length,ids:g.items.map(e=>e.id),topics:[...new Set(g.items.flatMap(e=>e.topics))].slice(0,6),summary:(anchor.note||anchor.text).slice(0,240),tone:anchor.tone||'neutral'}
  })
}
function importance(e){
  return (e.kind==='recuerdo'?3:0)+(/recuerda|importante|primera vez|por fin|mañana/i.test(e.text)?2:0)+(e.tone&&e.tone!=='neutral'?1:0)
}
export function recall(events,text,now,withReplies=false,withNotes=true){
  const query=terms(text),df=new Map()
  const normalized=norm(text).replace(/[^a-z0-9]+/g,' ').trim()
  const phrase=normalized.length>=9?normalized:''
  const rows=events.filter(e=>e.kind!=='entorno').map(e=>{
    const content=[e.text,withReplies?e.reply:'',withNotes?e.note:'',...e.topics].join(' ')
    const keys=terms(content)
    for(const k of keys)df.set(k,(df.get(k)||0)+1)
    return {e,keys,content:norm(content).replace(/[^a-z0-9]+/g,' ')}
  })
  const yesterday=new Date(now);yesterday.setDate(yesterday.getDate()-1)
  return rows.map(({e,keys,content})=>{
    const age=Math.max(0,now-e.t)/86400000
    const hits=[...query].filter(k=>keys.has(k))
    const lexical=hits.reduce((a,k)=>a+Math.log(1+(1+rows.length)/(1+df.get(k))),0)
    const phraseHit=!!phrase&&content.includes(phrase)
    const topicHits=(e.topics||[]).filter(topic=>{
      const value=norm(topic).replace(/[^a-z0-9]+/g,' ')
      return normalized.length>=4&&value.length>=4&&(normalized.includes(value)||value.includes(normalized))
    }).length
    const day=/\bayer\b/i.test(text)&&new Date(e.t).toDateString()===yesterday.toDateString()
    const matched=lexical>0||phraseHit||topicHits>0||day
    const score=matched
      ? lexical+Number(phraseHit)*5+Math.min(2,topicHits)*2+Number(day)*4+
        importance(e)*.55+1/(1+age)+(e.tone&&e.tone!=='neutral'?1.2:0)+
        (Object.values(e.mood||{}).some(v=>Math.abs(v)>0.25)?0.6:0)
      : 0
    return {e,score}
  }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score)
    .slice(0,4).map(({e})=>[e.id,new Date(e.t).toISOString(),e.kind,e.text.slice(0,300),e.reply?.slice(0,130)||''])
}

export function eligible(c,events,now,last,idle,away=false){
  if(!c.autonomía||!c.iniciativaLibre||!c.memoria||(idle>300&&!(away&&c.ausente&&c.ideasPrivadas&&c.taller&&c.diario))||idle<15||now-last<c.intervalo*60000)return false
  const h=new Date(now).getHours()
  if(c.desde===c.hasta||(c.desde<c.hasta?h>=c.desde&&h<c.hasta:h>=c.desde||h<c.hasta))return false
  if(events.some(e=>now-e.t<3600000&&['silencio','apoyo'].includes(e.tone)))return false
  return !events.some(e=>now-e.t<300000&&e.kind==='charla')
}

// Ignore minor changes only for background descriptions. Click checks remain exact.
export function smallChange(a,b) {
  if (!a.length || a.length!==b.length) return false
  let different=0
  for(let i=0;i<a.length;i+=4){
    if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>45) different++
  }
  return different*4/a.length<.025
}