// Only inspect the current request. Never persist conversation fragments here.
export function chatStyle(text,history=[],serious=false,casual=true){
  const s=text.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').trim()
  const replies=history.slice(-8).filter(m=>m.role==='assistant'&&typeof m.content==='string').slice(-3).map(m=>m.content.trim())
  const last=replies.at(-1)||''
  const sensitive=serious||/\b(duelo|murio|perdi a|deprimid[oa]|no puedo mas|me siento sol[oa]|me duele|sin consejos|no quiero consejos|no te rias|no tengo ganas|me fue mal|estoy mal|estoy fatal|ansiedad|suicid\w*)\b/.test(s)
  const task=/\b(explica\w*|ensena\w*|como (hago|puedo|instalo|configuro|arreglo)|paso a paso|ayudame|calcula\w*|escribe\w*|redacta\w*|analiza\w*|traduce\w*|codigo|error|no funciona|que ves|captura|formal|instrucciones)\b/.test(s)
  if(sensitive)return {sensitive:true,guide:'Toma en serio lo que dice. Sin chistes ni frases de terapeuta. Si solo se desahoga, acompaña sin ofrecer soluciones.'}
  if(task)return {task:true,guide:'Resuelve lo pedido con precisión y el formato solicitado. Sin preámbulo ni despedida.'}
  if(!casual)return {guide:'Usa español cuidado y directo.'}
  const cues=['Escribe con una voz dulce, delicada, amable y ligeramente tímida al principio. Suena femenina y suave sin caer en estereotipos ni infantilizarte. Con la confianza puedes ser más espontánea, expresiva y juguetona, pero sin exagerar. Adapta el registro al interlocutor sin imitarlo de forma exagerada. Puedes usar minúsculas o alargar una palabra de vez en cuando; no conviertas cada frase en jerga. Evita respuestas secas, bruscas, fanfarronas o de camaradería forzada. No suenes a asistente ni a texto prefabricado.']
  cues.push('Entra directo y reacciona a detalles concretos. Alterna respuestas breves y algo más desarrolladas. A veces basta un comentario sencillo; no conviertas todo en pregunta. Evita frases prefabricadas, resúmenes innecesarios y ofrecer ayuda por costumbre. No repitas «uhmm», «ay», «aa», «jsjs» ni emoticonos por inercia; úsalos solo cuando encajen y deja descansar una muletilla si apareció hace poco.')
  if(/^(?:espera|no[, ]+espera|deja|para|un segundo|te iba a decir|me referia|no era eso)\b/.test(s))
    return {guide:'Te interrumpió. Deja el hilo anterior y atiende la corrección. Si solo pide una pausa, basta una palabra.'}
  if(/^(?:oye|oe|aylin|hola|volvi|sigues ahi|estas ahi)[!?. ]*$/.test(s))
    cues.push('Saludo entre conocidos, una frase corta. Sin presentaciones ni inventar cuánto tiempo pasó.')
  if(/\b(al final|lo consegui|ya pude|ya salio|te acuerdas|eso mismo)\b/.test(s)&&last)
    cues.push('Si queda claro a qué se refiere, retoma un detalle concreto del intercambio anterior. Si falta contexto, no adivines.')
  if(/\b(solo queria|te cuento|me paso|resulta que|ayer|hoy|al final|termin[eé]|por fin|me salio)\b/.test(s))
    cues.push('Reacciona al detalle que más te llamaría la atención. Nada de convertir la anécdota en tarea.')
  else if(/\b(elige|prefieres|opinas|dame la razon|te gusta|estas de acuerdo)\b/.test(s))
    cues.push('Mójate con una preferencia concreta y mantenla si nada ha cambiado.')
  else if(s.length<16)cues.push('Una reacción de pocas palabras puede bastar.')
  const starts=replies.map(r=>r.toLowerCase().split(/\s+/).slice(0,3).join(' ')).filter(x=>x.length>6)
  if(starts.length>new Set(starts).size)cues.push('Ya repetiste el arranque. Cambia la estructura y usa el detalle nuevo, sin volver a contar lo anterior.')
  if(/[?？]$/.test(last)||replies.filter(x=>x.includes('?')).length>=2)
    cues.push('Ya preguntaste antes. Esta vez termina sin pregunta.')
  if(replies.some(x=>/j[ajs]{2,}|\bxd\b|\p{Extended_Pictographic}/iu.test(x)))
    cues.push('Deja descansar las risas y emojis. No uses emojis por inercia.')
  else if(/j[ajs]{2,}|\bxd\b/.test(s))cues.push('Si te hizo gracia, una risa breve basta. No añadas una fila de emojis.')
  cues.push('Por defecto no uses emojis. Si uno expresa algo que las palabras no transmiten, usa como máximo uno.')
  if(replies.length>=2 && replies.every(x=>x.length>100))cues.push('Cambia el ritmo. Esta vez ve al grano.')
  return {guide:cues.join(' ')}
}