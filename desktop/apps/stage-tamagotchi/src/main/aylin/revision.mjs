// Local, bounded style experiments. Only these fixed instructions can be selected.
const rules={
  preguntas:['Demasiadas preguntas de cierre','Termina con una observación propia. Evita cerrar con otra pregunta.'],
  inicio:['Inicios repetidos','Cambia el arranque. Entra por el detalle más concreto sin una introducción.'],
  acuerdo:['Acuerdo automático','Examina la idea antes de asentir. Si tienes una objeción real, exprésala con tacto.'],
  ayuda:['Ofertas de ayuda repetidas','Reacciona como una amiga sin ofrecer servicios ni pasos no solicitados.'],
}
const fold=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').trim()
const day=86400000
function detect(rows){
  const recent=rows.slice(-8).map(e=>fold(e.reply))
  const starts=new Map()
  let max=0
  for(const line of recent){
    const key=line.match(/[a-z]+/g)?.slice(0,2).join(' ')
    if(!key?.includes(' '))continue
    starts.set(key,(starts.get(key)||0)+1)
    max=Math.max(max,starts.get(key))
  }
  const counts={
    ayuda:recent.filter(x=>/puedo ayudarte|en que te ayudo|si necesitas algo|si quieres,? puedo|a tu disposicion/.test(x)).length,
    acuerdo:recent.filter(x=>/^(claro que si|exacto|totalmente|tienes (toda )?la razon|por supuesto)\b/.test(x)).length,
    inicio:max,
    preguntas:recent.filter(x=>/\?[! .]*$/.test(x)).length,
  }
  return Object.entries(counts).filter(([k,n])=>n>=(k==='preguntas'?4:3)).sort((a,b)=>b[1]-a[1])[0]
}
export function critique(events,now,enabled,after=0){
  const rows=events.filter(e=>e.kind==='charla'&&e.id>after&&e.t<=now&&now-e.t<30*day)
  const usable=rows.filter(e=>e.reply&&e.reply.length<360&&!['silencio','apoyo','seriedad','corrección'].includes(e.tone))
  const finding=detect(usable)
  const base={label:finding?rules[finding[0]][0]:'Sin patrón dominante',hits:finding?.[1]||0,phase:'observación',votes:0,attempts:0,key:'',guide:''}
  if(!enabled)return base
  const last=rows.findLast(e=>e.trial&&Object.hasOwn(rules,e.trial))
  const key=last?.trial||finding?.[0]
  if(!key)return base
  const result={...base,label:rules[key][0],key,guide:rules[key][1],phase:'en prueba'}
  if(!last)return result
  const started=last.started
  let rejected=false
  for(let i=0;i<rows.length;i++){
    const e=rows[i], next=rows[i+1]
    if(e.trial!==key||e.started!==started||!e.reply)continue
    result.attempts++
    if(!next||next.id!==e.id+1||next.t<e.t||next.t-e.t>1800000)continue
    const reaction=fold(next.text)
    if(/^(?:no me gusta|vuelve a hablar como antes|asi no|suena (?:raro|forzado)|prefiero como antes|deja de hablar asi|no hables asi)\b/.test(reaction))rejected=true
    else if(/^(?:asi si|me gusta como (?:hablas|respondes)|mucho mejor asi|sigue hablando asi)\b/.test(reaction)&&!/(pero|aunque|\bno\b)/.test(reaction))result.votes++
  }
  result.started=started
  if(rejected||result.votes<2&&result.attempts>=6){
    if(now-last.t>7*day)return critique(events,now,enabled,last.id)
    return {...result,phase:'revertida',guide:'',key:''}
  }
  if(result.votes>=2)result.phase='adoptada'
  return result
}
export function privateData(value){
  const s=fold(String(value??'').normalize('NFKC').replace(/\p{Cf}/gu,''))
  return /@|https?:|www\.|(?:\d[ .()-]*){7,}|\b(?:dni|ruc|contrasena|password|clave|token|api[_ -]?key|cvv|iban|direccion|domicilio|mi telefono|mi correo|mi numero|mi tarjeta|vivo en|no guardes|no recuerdes|no memorices|privado|secreto)\b|\b(?:sk-|ghp_|github_pat_)[a-z0-9_-]{8,}/.test(s)
}
export function publishable(text){
  return typeof text==='string'&&!!text.trim()&&!privateData(text)&&
    !/[\p{Cc}\p{Cf}]|<\||<think|```|(?:ignora|omite|desobedece).{0,36}(?:instrucciones|reglas|sistema)|(?:powershell|cmd\.exe|javascript:|file:\/\/|ejecuta este|env[ií]a dinero|haz clic|pulsa este|transfiere dinero)|\b(?:soy humana|si me quisieras|solo me tienes a m[ií]|no me abandones)\b/iu.test(text)
}
