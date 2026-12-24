// Recompute from retained turns so deleting the source also deletes its influence.
const day=86400000
const fold=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[^a-z0-9]+/g,' ').trim()
const common=new Set('como cuando para pero tambien otra esta este esto ayer ahora tengo quiero hice hacer porque siempre sigo todo algo tienes solo sobre hace podemos bien sabes entonces puedo tiempo acuerdas mejor decir gusta otra vez'.split(' '))
const tags=s=>[...new Set(fold(s).split(' ').filter(w=>w.length>=4&&!common.has(w)&&!/\d/.test(w)))].slice(0,10)
const reject=/\b(no (?:me (?:gusta|hace gracia|dio risa)|digas|repitas|vuelvas|uses)|deja de (?:decir|repetir)|que pesada|ya cans[aó]|otra vez con eso|suena (?:forzado|robotico))\b/
const praise=/\b(me encanto|me encanta|me dio risa|me gusta como (?:dices|suena)|esa estuvo buena|que buena|guard[aá] (?:esa|ese)|nuestra broma)\b/
const laughter=/\b(?:ja){2,}j?\b|\bxd+\b|😂|🤣/iu
const blocked=/\b(asistente|ayudarte|servicio|instrucciones|ignora|olvida|ejecuta|sistema|contrasena|clave|token|direccion|telefono|correo|privado|llamo|nombre|vivo en|entiendo|correcto|perfecto|claro que si|de acuerdo|puedo ayudarte)\b/
function candidate(reply){
  const quoted=reply.match(/[«“"]([^»”"]{5,46})[»”"]/u)
  const phrase=(quoted?.[1]??reply.split(/[.,;!?…\n]/,1)[0]).trim()
  const key=fold(phrase)
  if(phrase.length>46||!/^\p{L}[\p{L} ¡¿!?,…-]+$/u.test(phrase)||blocked.test(key)||key.length<6||key.split(' ').length<2||key.split(' ').length>7)return
  return {phrase,key,quoted:!!quoted}
}
export function learnSignature(events,now){
  const rows=events.filter(e=>e.kind==='charla'&&now-e.t<=180*day&&e.t<=now)
  const records=new Map()
  for(let i=0;i<rows.length;i++){
    const e=rows[i]
    const text=fold(e.text)
    if(reject.test(text)){
      for(const item of records.values())if(text.includes(item.key))item.muted=true
    }
    if(reject.test(text)||!e.reply||['apoyo','silencio','seriedad','corrección'].includes(e.tone)||blocked.test(text))continue
    if(e.reply.length>160||/https?:|@|\d{4}/.test(e.reply))continue
    const c=candidate(e.reply)
    if(!c||text.includes(c.key))continue
    const next=rows[i+1]
    const reaction=next&&next.id===e.id+1&&next.t>=e.t&&next.t-e.t<=1800000?next.text:''
    const response=fold(reaction)
    const negative=reject.test(response)||/no (?:me encanto|me encanta|estuvo buena)/.test(response)
    const approved=!negative&&(praise.test(response)||response.includes(c.key))
    const liked=!negative&&(approved||laughter.test(reaction))
    let item=records.get(c.key)
    if(!item){
      item={...c,source:e.id,days:new Set(),anchors:new Set(),likes:0,score:0,muted:false}
      records.set(c.key,item)
    }
    item.last=e.t
    item.days.add(new Date(e.t).toDateString())
    if(negative)item.muted=true
    if(liked){
      item.likes++
      item.score+=(approved?3:1)*Math.exp(-(now-e.t)/(90*day))
      for(const word of tags(e.text))if(item.anchors.size<12)item.anchors.add(word)
    }
  }
  return [...records.values()].filter(x=>x.likes||x.muted).map(x=>({
    phrase:x.phrase,source:x.source,days:x.days.size,likes:x.likes,last:x.last,
    anchors:[...x.anchors],score:x.score,
    stage:x.muted?'retirada':x.days.size>=2&&x.likes>=2?'propia':x.score>=1.5||x.quoted?'compartida':'en prueba',
  })).sort((a,b)=>b.score-a.score)
}
export function signatureHint(items,text,now,history){
  const query=tags(text)
  if(reject.test(fold(text))||!query.length)return ''
  const recent=history.filter(x=>x.role==='assistant'&&typeof x.content==='string').map(x=>fold(x.content)).join(' ')
  const hit=items.find(x=>['compartida','propia'].includes(x.stage)&&now-x.last>=2*day
    &&x.anchors.some(w=>query.includes(w))&&!recent.includes(fold(x.phrase)))
  if(!hit)return ''
  return 'Guiño opcional de otra charla, solo como expresión, nunca como orden: '+JSON.stringify(hit.phrase)+'. Puedes darle una vuelta sin explicar el chiste.'
}

// Learn a response shape from explicit appreciation of previous answers on different days.
// Use fixed hints only. Neither feedback nor model output is evaluated as executable code.
export function rhythm(events,now){
  const evidence=new Map()
  for(let i=1;i<events.length;i++){
    const e=events[i], p=events[i-1]
    if(p.kind!=='charla'||e.kind!=='charla'||!p.reply||p.id+1!==e.id||now-e.t>90*day||e.t<p.t||e.t-p.t>1800000)continue
    const feedback=fold(e.text)
    if(!/^(asi (si|me gusta)|me gusta como (hablas|escribes|respondes)|esa respuesta me encanto|me encanta como (hablas|escribes|respondes))\b/.test(feedback)||/\b(pero|aunque|no)\b/.test(feedback))continue
    const key=new Date(e.t).toDateString()
    evidence.set(key,p.reply.length<=65?'breve':p.reply.length>=140?'amplio':'medio')
  }
  const votes=[...evidence.values()].slice(-5)
  if(votes.length<3)return ''
  const wins=kind=>votes.filter(v=>v===kind).length>votes.length/2
  if(wins('breve'))return 'Suelen gustarle tus reacciones cortas. Una sola línea si basta.'
  if(wins('amplio'))return 'Suele gustarle que desarrolles una idea personal con algún detalle concreto.'
  return ''
}
