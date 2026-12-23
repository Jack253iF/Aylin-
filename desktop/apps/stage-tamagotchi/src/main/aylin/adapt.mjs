const day = 86400000
const bands = ['madrugada', 'mañana', 'tarde', 'noche']
const band = t => Math.floor(new Date(t).getHours()/6)
const key = s => s.trim().toLowerCase().normalize('NFC')
const excluded = new Set('seguimos contigo genial perfecto vale bueno gusta encanta parece quiero prefiero ahora hacer vamos hablar estoy tengo siempre nunca puedes sobre también gracias aylin hoy mañana ayer noche tarde cuando cómo para esta esto porque'.split(' '))

// Derive everything from retained evidence so that erasing a turn also unlearns it.
export function adapt(events, c, now, mood, current) {
  const groups = new Map(), signals = new Map(), preferences = new Map()
  const threads = new Map()
  for (const e of events) {
    if (!c.memoria || e.kind !== 'charla' || e.t > now) continue
    const age = (now-e.t)/day
    const date = new Date(e.t).toDateString()
    const topics = [...new Set(e.topics.map(key).filter(t=>t.length>=3 && !excluded.has(t) && !/^(?:[jh][aeiou]){2,}j?$|^xd+$|^\d+$/u.test(t)))]
    if (c.diario) for (const topic of topics) {
      const thread = threads.get(topic) || {topic, first:e.t, days:new Set()}
      thread.last = e.t
      thread.days.add(date)
      thread.source = e.id
      thread.tone = e.tone
      threads.set(topic,thread)
    }
    if (!c.hábitos || !e.habit || age>=28) continue
    const pref = key(e.text).match(/^(ya no me gusta|no me gusta|me gusta|prefiero) (.{2,60}?)[.!]?$/u)
    if (pref) {
      preferences.delete(pref[2])
      preferences.set(pref[2],pref[1]+' '+pref[2])
    }
    for (const topic of topics) {
      const slot = band(e.t), id = slot+'|'+topic
      const g = groups.get(id) || {topic,slot,dates:new Map()}
      g.dates.set(date,e.t)
      groups.set(id,g)
    }
    const evidence = {juego:['humor',1],seriedad:['humor',-1],silencio:['iniciativa',-1],corrección:['escepticismo',1],apoyo:['sensibilidad',1]}[e.tone]
    if (evidence) {
      const [trait, direction] = evidence
      const dates = signals.get(trait) || new Map()
      dates.set(date,direction*Math.exp(-age/14))
      signals.set(trait,dates)
    }
  }
  const changes = []
  for (const [trait, dates] of signals) {
    if (dates.size<2) continue
    const shift = Math.round(Math.max(-12,Math.min(12,[...dates.values()].reduce((a,b)=>a+b,0)*c.evolución/30)))
    const base = c.rasgos[trait]
    const before = current[trait]
    current[trait] = Math.max(0,base-20,Math.min(100,base+20,before+shift))
    if (current[trait]!==before) changes.push({trait,days:dates.size,shift:Math.round((current[trait]-before)*100)/100})
  }
  const routines = []
  for (const {topic,slot,dates} of groups.values()) {
    const times = [...dates.values()]
    if (times.length<3 || now-Math.max(...times)>10*day) continue
    const recent = times.filter(t=>now-t<7*day).length
    routines.push({topic,period:bands[slot],days:times.length,recent,active:slot===band(now)})
  }
  routines.sort((a,b)=>Number(b.active)-Number(a.active)||b.recent-a.recent||b.days-a.days)
  const arcs = [...threads.values()].filter(t=>t.days.size>=2)
    .sort((a,b)=>b.last-a.last).slice(0,8).map(t=>({...t,days:t.days.size}))
  const stance = mood.frustración>45 ? 'pausada y prudente' :
    mood.energía<38 ? 'tranquila y breve' :
    mood.alegría>=65 && mood.energía>=55 ? 'animada y juguetona' :
    mood.curiosidad>65 && mood.confianza>55 ? 'curiosa y cercana' : 'atenta y serena'
  return {routines:routines.slice(0,8),changes,arcs,stance,preferences:[...preferences.values()].reverse().slice(0,5)}
}
