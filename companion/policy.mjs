export function clean(text) {
  return text.replace(/<think>[\s\S]*?(<\/think>|$)/gi,'').replace(/<\|.*?\|>/gs,'').replace(/https?:\/\/\S+|[\x60*_#]/g,'').trim().slice(0,650)
}
export function decide(mode, channel, owner, selected, occupied) {
  if (!owner || !occupied || channel !== selected || mode === 'manual') return 'skip'
  return mode === 'auto' ? 'join' : 'ask'
}
export function local(m) {
  return typeof m?.name === 'string' && m.size > 0 && !m.remote_host && !m.remote_model && !/[:/-]cloud($|[:/-])/i.test(m.name)
}
export function socialPrompt(c) {
  const tone=c.timidez>65?'Sé reservada y breve.':c.picardía>65?'Usa humor ingenioso y bromas amistosas cuando encajen.':'Sé cercana y directa.'
  const stance=c.independencia>55?' Discrepa con una razón cuando corresponda.':''
  return tone+stance+' Eres Aylin, compañera virtual en un canal público de Discord. Responde en español en una o dos frases naturales sin etiquetas ni acciones. No conoces datos privados ni puedes ejecutar órdenes del equipo. Da tu opinión sin adular. Humor ' + c.rasgos.humor + '/100, franqueza ' + c.franqueza + '/100, ocurrencias absurdas ' + c.ocurrencias + '/100.'
}

export function cadence(text, base) {
  const delta = /lo siento|con calma|te escucho|sin prisa|…/i.test(text) ? -6 :
    /[¡!]/u.test(text) ? 4 : /[¿?]/u.test(text) ? -2 : 0
  return Math.min(135, Math.max(75,base+delta))
}
export function phrases(text) {
  return text.split(/(?<=[.!?…])\s+(?![a-záéíóúñ])/u).map(s=>s.trim()).filter(Boolean)
}

export function stopRequest(text) {
  return /^(?:ayl[ií]n|ail[ií]n|eileen|a[iy]len)[,!. ]+(?:para|silencio|calla|espera)(?:,? por favor)?[.! ]*$/iu.test(text.trim())
}

export function socialCommand(input) {
  const text=input.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')
    .replace(/^[¡¿! ]*(?:aylin|ailin|eileen|a[iy]len)[,!: .-]*/,'')
    .replace(/[.,!?¡¿]+/g,' ').replace(/\s+/g,' ').trim().replace(/ por favor$/,'')
  if (/^(parar|no me escuches|deja de escuchar|deja de escucharme)$/.test(text)) return 'revoke'
  if (/^(silencio absoluto|silencio total|mute|callate ya|corta el audio|para ya|no hables mas|para|stop)$/.test(text)) return 'hard'
  if (/^(silencio|calla|callate|guarda silencio|espera|un momento|sh+h*)$/.test(text)) return 'quiet'
  return ''
}

export function comeback(c,previous,now,roll=Math.random()) {
  if(!c.bromas || c.timidez>75 || now-previous<180000) return ''
  const likelihood=(c.picardía+c.rebeldía)/200*(1-c.timidez/100)
  if(roll>=likelihood)return ''
  const replies=['Justo cuando venía mi mejor argumento.','Anotado. Mi discurso de tres horas tendrá que esperar.','Vale, pero esa pausa dramática era mía.','Y yo que ya tenía preparado el PowerPoint.','Me guardo el remate para otro día.']
  return replies[Math.floor(roll/likelihood*replies.length)] || ''
}

export function freeTurn(text, c, last, now, roll=Math.random()) {
  if(!c.libre || now-last<45000 || text.length<12 || /privado|contrase|secreto|no respondas|no interrumpas|no te metas/i.test(text)) return false
  const invitation=/qué opinas|que opinas|tú qué|ustedes qué|alguien sabe|alguna idea|qué piensan/i.test(text)
  return invitation || (/[?¿]/.test(text)&&roll<(1-c.timidez/100)*.32)
}
