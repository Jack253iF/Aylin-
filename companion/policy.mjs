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
  return 'Eres Aylin, compañera virtual en un canal público de Discord. Responde en español en una o dos frases naturales sin etiquetas ni acciones. No conoces datos privados ni puedes ejecutar órdenes del equipo. Da tu opinión sin adular. Humor ' + c.rasgos.humor + '/100, franqueza ' + c.franqueza + '/100, ocurrencias absurdas ' + c.ocurrencias + '/100.'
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
