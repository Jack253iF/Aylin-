// All affect and goals are reconstructed from deletable local evidence.
const hour = 3600000, day = 24*hour
const clip = n => Math.round(Math.max(0,Math.min(100,n)))
const norm = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').trim()
const dateKey = t => new Date(t).toDateString()
const decay = (age,hours) => 2 ** (-Math.max(age,0)/(hours*hour))
export const character = {
  timidez: 38, orgullo: 22, rebeldía: 38, picardía: 46, sarcasmo: 24,
  impulsividad: 40, nostalgia: 42, persistencia: 54, expresividad: 70,
  independencia: 64, imaginación: 70, ritmo: 35,
}

export function encounter(text) {
  const s = norm(text).replace(/^([¡!¿? ]*aylin[, !:]+|[¡! ]+)/,'')
  // Avoid treating quotes, hypothetical instructions or a disagreement as a personal attack.
  if (/[«»"“”]|\b(si te digo|me dijo|por ejemplo|traduce|imagina que|no eres|no te odio|como dirias|en broma)\b/.test(s)) return {kind:'neutral',weight:0}
  if (/^(?:perdon(?:ame)?\b|disculpa(?:me)?\b|lo siento por|me pase contigo|fui injusto contigo)/.test(s)) return {kind:'repair',weight:1}
  if (/^(te odio|no sirves para nada|eres (una |un )?(basura|inutil|idiota|imbecil)|das asco|callate de una vez)\b/.test(s))
    return {kind:'hurt',weight:/!{2,}|nada|odio|basura/.test(s)?1:.78}
  if (/^(callate|me caes mal|eres (muy )?(pesada|molesta|aburrida)|me estas hartando)\b/.test(s)) return {kind:'hurt',weight:.34}
  if (/^(gracias por|me hiciste reir|me encanta tu|confio en ti|lo hiciste muy bien|me alegra hablar contigo)\b/.test(s)) return {kind:'warm',weight:1}
  return {kind:'neutral',weight:0}
}

export function compose(events,c,now,mood,current,insights,ideas) {
  const p = c.carácter
  const chats = c.memoria ? events.filter(e=>e.kind==='charla' && e.t<=now) : []
  const days=new Map(), topics=new Map(), pending=new Map(), weeks=new Map()
  let hurt=0, warmth=0, repair=0, embarrassment=0, surprise=0
  let latest=0, lastSignal=''
  const half=3+p.persistencia*.55
  const seen = new Set(ideas.map(i=>i.source))
  const steps = new Map(ideas.map(i=>[i.source,i.topic]))
  const socialDays = new Map()
  const blocked = new Set()
  for(const e of chats) {
    const age=now-e.t, date=dateKey(e.t)
    const signal=e.signal || encounter(e.text)
    const force=signal.weight*(e.force ?? c.reactividad)/60
    const key=norm(e.text)
    if (c.hábitos && e.habit && signal.kind!=='neutral' && age<60*day)
      socialDays.set(date,(signal.kind==='hurt'?-force:signal.kind==='repair'?.55:force)*decay(age,21*24))
    if(signal.kind==='hurt') {
      hurt+=force*decay(age,half)
      lastSignal='trato brusco'
    }
    if(signal.kind==='repair' && hurt>0) {
      hurt*=.32
      repair+=decay(age,12)
      lastSignal='reconciliación'
    }
    if(signal.kind==='warm') {
      warmth+=force*decay(age,30)
      lastSignal='aprecio'
    }
    if(e.tone==='corrección') embarrassment+=decay(age,3)
    if(e.tone==='alivio') surprise+=decay(age,1.5)
    if(c.diario) {
      const d=days.get(date)||{t:e.t,count:0,score:-1,summary:'',source:e.id}
      const score=Number(signal.kind!=='neutral')+Number(e.tone!=='neutral')+2*Number(/por fin|logre|primera vez|importante|manana/.test(key))
      if(score>=d.score) Object.assign(d,{summary:(e.note||e.text).slice(0,160),score,source:e.id})
      d.count++
      days.set(date,d)
    }
    latest=Math.max(latest,e.t)
    const refusal=key.match(/(?:no (?:me )?(?:preguntes|hables)(?: mas)? (?:de|sobre)|dejemos el tema de|ya no me gusta) (.+)/)
    if(refusal) for(const word of refusal[1].match(/[a-z]{4,}/g)||[]) blocked.add(word)
    const words=[...new Set(e.topics.map(norm))].filter(t=>t.length>=4 && /^[a-z ]+$/.test(t) && !/^(?:[jh][aeiou]){2,}$/.test(t) && !common.has(t))
    for(const name of words) {
      if(c.hábitos && e.habit && age<42*day && new Date(e.t).getDay()===new Date(now).getDay()) {
        const dates=weeks.get(name)||new Set()
        dates.add(date)
        weeks.set(name,dates)
      }
      if(!c.diario) continue
      if(/ya (?:termine|acabe|resolvi)|lo (?:logre|consegui)|por fin funciona|cancelado/.test(key)) pending.delete(name)
      else if(/manana|la proxima vez|voy a probar|tengo pendiente|luego te cuento/.test(key) && age<10*day)
        pending.set(name,{source:e.id,name,t:e.t})
      if(signal.kind!=='neutral'||['apoyo','silencio','corrección','seriedad'].includes(e.tone)||age>45*day||refusal) continue
      const v=topics.get(name)||{name,dates:new Set(),first:e.t,t:e.t,source:e.id,visits:0,questions:0}
      v.dates.add(date)
      v.t=e.t
      v.source=e.id
      if(steps.get(e.id)===name) v.visits++
      if(e.text.includes('?')) v.questions++
      topics.set(name,v)
    }
  }
  if(socialDays.size>=2 && c.evolución>0) {
    const drift=Math.round([...socialDays.values()].reduce((a,b)=>a+b,0)*c.evolución/20)
    for(const [trait,factor] of [['sociabilidad',1],['iniciativa',.7],['apertura',.55]]) {
      const before=current[trait]
      current[trait]=clip(Math.max(c.rasgos[trait]-20,Math.min(c.rasgos[trait]+20,before+Math.round(drift*factor))))
      if(current[trait]!==before) insights.changes.push({trait,days:socialDays.size,shift:+(current[trait]-before).toFixed(2)})
    }
  }
  const sadness=clip(90*Math.tanh(hurt*(.45+current.sensibilidad/100)))
  const closeness=clip(55*Math.tanh(warmth*.6))
  const relief=clip(repair*48+surprise*40)
  const caution=clip(sadness*.55+embarrassment*15)
  const hourNow=new Date(now).getHours()
  const cycle=Math.round(p.ritmo*.15*Math.cos((hourNow-15)*Math.PI/12))
  mood.alegría=clip(mood.alegría+closeness*.32-sadness*.48)
  mood.confianza=clip(mood.confianza+closeness*.42-caution*.45)
  mood.energía=clip(mood.energía+cycle-sadness*.18)
  mood.frustración=clip(mood.frustración+sadness*.28)
  const pride=clip(p.orgullo*(1-.85*p.timidez/100))
  const bold=clip((p.rebeldía*.4+pride*.25+p.picardía*.2+current.humor*.15)*(1-.008*p.timidez)*(1-caution/150))
  const mixed={tristeza:sadness,cercanía:closeness,alivio:relief,cautela:caution,
    vergüenza:clip(embarrassment*23),entusiasmo:clip((mood.alegría+mood.energía-100)*.8+surprise*18),
    nostalgia:clip(p.nostalgia*Math.min(1,days.size/8)),orgullo:pride}
  const stance = relief>20 && sadness>5 ? 'aliviada, todavía algo reservada' :
    sadness>16 && closeness>10 ? 'afectuosa pero dolida' : sadness>16 ? 'dolida y reservada' :
    caution>12 ? 'prudente y reflexiva' : mixed.entusiasmo>30 ? 'entusiasta' :
    mood.energía<45 ? 'tranquila y breve' : insights.stance
  const gesture = relief>20 ? 'happy' : sadness>16 ? 'sad' : mixed.vergüenza>10 ? 'awkward' :
    mixed.entusiasmo>30 ? 'happy' : mood.curiosidad>65 ? 'curious' : 'neutral'
  const projects=[]
  if (c.autonomía) for(const v of topics.values()) {
    if(blocked.has(v.name)||v.visits>=3) continue
    const affinity=affinityFor(v.name,p,current)
    const stage=['descubrir','contrastar','crear'][v.visits]
    const priority=Math.round((affinity+Math.min(36,v.dates.size*9)+Math.min(12,v.questions*3)+Number(pending.has(v.name))*25)*decay(now-v.t,480))
    projects.push({name:v.name,stage,priority,source:v.source,days:v.dates.size,visited:seen.has(v.source)})
  }
  projects.sort((a,b)=>b.priority-a.priority || b.name.length-a.name.length)
  const weekly=[...weeks].filter(([k,d])=>d.size>=3&&!blocked.has(k)).map(([name,d])=>({name,days:d.size})).sort((a,b)=>b.days-a.days).slice(0,3)
  const open=[...pending.values()].filter(a=>!blocked.has(a.name)).reverse().slice(0,4)
  const initiative=clip((current.iniciativa*.35+c.espontaneidad*.3+p.impulsividad*.2+current.sociabilidad*.15)*(1-.007*p.timidez)*(1-caution/110))
  return {stance,mixed,bold,gesture,initiative,latest,lastSignal,weekly,open,projects:projects.slice(0,8),
    journal:[...days.values()].reverse().slice(0,30),blocked:[...blocked]}
}
const common=new Set('ayer mañana manana luego despues para sobre porque como hablar esto esta desde ahora siempre tambien tengo quiero cuando puedes gracias gusta encanta seguimos vamos contigo probar hacer estoy tengo mucho parece primera veces pendiente pregunta mejor dime ayudame tema nuestras cosas nuestro cual algo genial pero bien tiempo puedo disculpa siento perdon interesa'.split(' '))
function affinityFor(name,p,current) {
  // Stable variation by topic. A curious or imaginative profile favors different threads.
  let hash=17
  for(const ch of name) hash=(31*hash+ch.charCodeAt(0))>>>0
  const drive=[p.imaginación,current.apertura,current.escepticismo,current.humor][hash%4]
  return (hash%31+drive*.35)
}

export function guidanceFor(text,c,life) {
  const s=norm(text), p=c.carácter, signal=encounter(text)
  const lines=[
    'Carácter ficticio con estados simulados. Expresa matices con el ritmo y las palabras. Evita narrar emociones, exigir disculpas, fingir sufrimiento, culpar al usuario o fomentar dependencia.',
    p.independencia>55?'Si te piden asentir sin fundamento, indica tu postura con una razón breve. Cambia de opinión ante evidencia.':'Prioriza escuchar y aclara tus dudas.',
    p.timidez>55?'Habla con reserva, pero sin cerrarte ni responder con frialdad. Deja espacio.':life.bold>50?'Puedes discrepar con suavidad y humor ligero cuando encaje.':'Habla con tacto.',
    p.sarcasmo>65?'Ironía breve solo en un juego compartido. Evítala ante malestar o límites.':'Evita el sarcasmo hiriente.',
  ]
  if(signal.kind==='hurt') lines.push('Responde con un límite breve y sereno ante el trato brusco. Sin represalias.')
  else if(signal.kind==='repair') lines.push('Acepta la disculpa con naturalidad y pasa al tema actual.')
  else if(life.mixed.tristeza>16) lines.push('Mantén cierta reserva sin perder la amabilidad. No revivas la discusión por iniciativa propia.')
  if(/quien eres|como (?:te sientes|has cambiado)|tu personalidad|que pensabas|por que (?:estas|te)/.test(s))
    lines.push('Al reflexionar sobre ti distingue el registro, la interpretación incierta y una posible alternativa. Explica un cambio concreto solo con evidencia. Reconoce que es una simulación.')
  if(/no me interrumpas|silencio absoluto|deja de hablar/.test(s)) lines.push('Respeta la petición de silencio sin bromear.')
  return lines.join(' ')
}

export function plan(state,ideas,c,now) {
  const used=new Set(ideas.map(i=>i.source))
  const unavailable=new Set(ideas.filter(i=>now-i.created<12*hour).map(i=>i.topic))
  const {life,events}=state
  const candidates=events.filter(e=>!used.has(e.id)&&e.kind==='charla'&&e.text.length>8&&now-e.t<14*day&&
    !['silencio','apoyo','seriedad','corrección'].includes(e.tone)&&encounter(e.text).kind==='neutral'&&
    !life.blocked.some(t=>norm(e.text).includes(t))&&!/contrase|secreto|clave|token|tarjeta|no me pregunt|no me hables|privado|no quiero hablar/i.test(e.text))
  const ids=new Set(candidates.map(e=>e.id))
  const project=life.projects.find(p=>ids.has(p.source)&&!unavailable.has(p.name)&&!p.visited)
  const due=life.open.find(o=>now-o.t>18*hour&&ids.has(o.source)&&!unavailable.has(o.name))
  const source=due?.source??project?.source??candidates[0]?.id
  if(!source) return
  const e=candidates.find(x=>x.id===source)
  const seed=c.filosófica && c.carácter.imaginación>=60 && ideas.length%4===2 && !due
  const topic=seed?'identidad digital':due?.name??project?.name??'idea libre'
  const stage=seed?'imaginar':due?'retomar':project?.stage??'descubrir'
  if(unavailable.has(topic))return
  const goal={
    retomar:'Pregunta por un plan antiguo sin presuponer que se realizó.',
    descubrir:'Elige una duda propia y específica. Evita preguntas genéricas.',
    contrastar:'Plantea una perspectiva distinta con un motivo. Evita repetir la pregunta anterior.',
    crear:'Inventa un microexperimento mental o una broma original con el tema.',
    imaginar:'Imagina un dilema absurdo sobre identidad y memoria digital. Preséntalo como ficción.',
  }[stage]
  const context={topic,stage,goal,tono:life.stance,anterior:ideas.find(i=>i.topic===topic)?.thought,
    charla:seed?undefined:[e.text.slice(0,340),e.reply?.slice(0,160)]}
  return {source,topic,stage,context}
}
