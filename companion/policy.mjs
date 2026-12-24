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
  return tone+stance+' Eres Aylin, personaje femenino de '+(c.edad??24)+' años en una llamada pública de Discord. Habla como una amiga de tú a tú. Reacciona a una cosa concreta. Una intervención corta basta. No leas risas, emojis ni abreviaturas. No conviertas una anécdota en consejo. Entra al tema, evita ofrecer servicios o acabar siempre con una pregunta. Sé honesta si preguntan qué eres. Responde en español en una o dos frases naturales sin etiquetas ni acciones. No conoces datos privados ni puedes ejecutar órdenes del equipo. Da tu opinión sin adular. Humor ' + c.rasgos.humor + '/100, franqueza ' + c.franqueza + '/100, ocurrencias absurdas ' + c.ocurrencias + '/100.'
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

export function publicStyle(history,text) {
  const recent=history.filter(t=>t.role==='user').slice(-3).map(t=>t.content).concat(text)
  const preference=[...recent].reverse().find(s=>/sin bromas|en serio|no bromees|puedes bromear|hazme reír|más bromas/i.test(s))
  if(preference&&/sin bromas|en serio|no bromees/i.test(preference))return ' Habla en serio, sin réplicas juguetonas.'
  if(/me preocupa|triste|necesito ayuda|tengo miedo/i.test(text))return ' Habla en serio, sin réplicas juguetonas.'
  if(/te equivocaste|eso es falso|estás segura/i.test(text))return ' Comprueba la última afirmación y admite la incertidumbre.'
  if(recent.filter(s=>/jaja|\bxd\b|broma/i.test(s)).length>=2)return ' Hay confianza para una broma nueva sobre el hilo de esta charla.'
  return ''
}

export function conversationalTurn(text,c,last,now,followUntil,roll=Math.random()){
  if(!c.libre||/privad[oa]|contrase|secreto|no respondas|no interrumpas|no te metas|no hables|déjame|calla|no quiero hablar/i.test(text))return false
  if(now<followUntil&&text.length>=3&&/^(sí|si,|no\b|claro|pues|porque|en realidad|yo creo|me parece|y tú|¿?por qué)/i.test(text.trim()))return true
  if(freeTurn(text,c,last,now,roll))return true
  if(now-last<90000||text.length<18||c.timidez>70)return false
  return /por fin|lo conseguí|lo logré|adivinen|tengo una teoría|se me ocurrió|qué raro/i.test(text)&&roll<(100-c.timidez)/160
}

export function sanitizeQuip(text) {
  const s=clean(text).replace(/^["«]|["»]$/g,'').trim()
  if(!s||s.length>90||s.split(/\s+/).length>13||/[?¿@\n\d]|idiota|imbécil|cállate|odio|quiero morir|culpa|necesito que/i.test(s))return ''
  return s
}

// Keep expressive spelling in chat. Normalize only the string sent to speech.
export function spoken(input){
  const laugh=/\b(?:j[aeiu]){2,}j?\b|\b(?:ja?js){1,}a?\b|\bxd+\b/giu
  const amused=/😂|🤣|😆|\b(?:ja){2,}|\bxd+\b/iu.test(input)
  const line=input.replace(laugh,' ')
    .replace(/\p{Extended_Pictographic}|\p{Emoji_Modifier}|[\u200d\ufe0f\u20e3]|\p{Regional_Indicator}/gu,' ')
    .replace(/([aeiouáéíóúñys])\1{2,}/giu,'$1')
    .replace(/\b(holaa|dimee|buenoo|sii|noo|oyee|volvistee|cuentaa)\b/giu,w=>w.toLowerCase()==='sii'?'sí':w.slice(0,-1))
    .replace(/\b(?:tmb|tbm)\b/gi,'también').replace(/\b(?:pq|xq)\b/gi,'porque')
    .replace(/\s+/g,' ').replace(/\s+([.,!?])/g,'$1').replace(/^[.,;: ]+/,'').trim()
  if(/[\p{L}\p{N}]/u.test(line))return line
  return amused?'Ja, ja.':/🥹|😭/.test(input)?'Ay…':''
}
