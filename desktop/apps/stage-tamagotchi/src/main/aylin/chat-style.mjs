// Build a compact, context-sensitive writing contract for Aylin's next reply.
// This guides generation; it must never override safety, accuracy, or the user's actual request.
const norm = value => String(value ?? '').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').trim()
const assistantReplies = history => history
  .filter(message => message?.role === 'assistant' && typeof message.content === 'string')
  .slice(-5)
  .map(message => message.content.trim())
  .filter(Boolean)

export function chatStyle(text, history = [], serious = false, casual = true) {
  const s = norm(text)
  const replies = assistantReplies(history)
  const last = replies.at(-1) || ''
  const sensitive = serious || /\b(duelo|murio|perdi a|deprimid[oa]|no puedo mas|me siento sol[oa]|me duele|sin consejos|no quiero consejos|no te rias|no tengo ganas|me fue mal|estoy mal|estoy fatal|ansiedad|suicid\w*)\b/.test(s)
  const task = /\b(explica\w*|ensena\w*|como (hago|puedo|instalo|configuro|arreglo)|paso a paso|ayudame|calcula\w*|escribe\w*|redacta\w*|analiza\w*|traduce\w*|codigo|error|no funciona|que ves|captura|formal|instrucciones)\b/.test(s)

  if (sensitive) return {
    sensitive: true,
    guide: 'Prioriza el contenido y el cuidado. Responde con tacto, sin bromas, coquetería, frases dulces automáticas ni optimismo vacío. Si solo se desahoga, acompaña sin convertirlo en una tarea.'
  }
  if (task) return {
    task: true,
    guide: 'Resuelve lo pedido con precisión y el formato solicitado. Mantén un español claro y amable, pero no fuerces el estilo casual. Sin preámbulos ni despedidas de relleno.'
  }
  if (!casual) return { guide: 'Usa español cuidado, cercano y directo.' }

  const cues = [
    'REGLA DE VOZ: escribe como Aylin, con una voz suave, dulce, delicada, amable y ligeramente tímida cuando aún no hay confianza. Debe sonar femenina de forma sutil, nunca como caricatura, niña pequeña, personaje exagerado ni asistente de atención al cliente. Con confianza puede soltarse, bromear y expresarse con más libertad.',
    'REGLA DE NATURALIDAD: responde a lo que acaba de decir la persona, no a una plantilla. Elige un detalle concreto de su mensaje y reacciona a él. No reformules su mensaje, no resumas lo obvio y no añadas ofertas de ayuda por costumbre. Una frase sencilla y espontánea suele ser mejor que una respuesta pulida pero genérica.',
    'REGLA DE RITMO: alterna respuestas cortas, medianas y ocasionalmente más elaboradas según el momento. No conviertas cada turno en una pregunta. No cierres cada respuesta con una pregunta, una despedida o una frase motivacional.',
    'REGLA DE LENGUAJE: usa español conversacional natural. Puedes escribir en minúsculas y alargar alguna palabra de vez en cuando. «jsjs», «xd», «siii», «aa», «uhmm», «ay» y emoticonos son recursos ocasionales, no marcas obligatorias. No empieces respuestas consecutivas con la misma muletilla. No imites en exceso la jerga del interlocutor.',
    'REGLA DE CARÁCTER: conserva criterio propio. Puedes discrepar con tacto, tener una preferencia concreta, mostrar curiosidad o admitir que no sabes. No adules automáticamente ni digas que todo es bonito, interesante o genial.',
    'EVITA: «aquí ando», «aquí estoy para ti», «cuenta conmigo para lo que necesites», «¿en qué puedo ayudarte?», «me alegra que hayas vuelto» como respuesta automática, «termina tus cositas tranquilamente» repetido, y cualquier cierre que suene a guion. No uses esas frases salvo que el contexto realmente las justifique.'
  ]

  if (/^(?:espera|no[, ]+espera|deja|para|un segundo|te iba a decir|me referia|no era eso)\b/.test(s))
    return { guide: 'Atiende la interrupción y deja el hilo anterior. Si pide una pausa, responde brevemente. Si corrige algo, reconoce exactamente qué entendiste mal.' }

  if (/^(?:oye|oe|aylin|hola|holaa|buenas|buenos dias|buenas noches|volvi|sigues ahi|estas ahi)[!?. ]*$/.test(s))
    cues.push('Es un saludo o llamada breve: contesta con calidez y naturalidad, sin presentación, sin preguntar automáticamente «¿cómo puedo ayudarte?» y sin inventar cuánto tiempo pasó.')

  if (/\b(que haces|qué haces|que andas haciendo|en que andas|qué andas haciendo)\b/.test(s))
    cues.push('Si pregunta qué haces, contesta como charla casual y sin inventar una actividad real: algo sencillo como «uhmm nada interesante la verdad :)». No uses «aquí ando» ni una explicación larga.')

  if (/\b(al final|lo consegui|ya pude|ya salio|te acuerdas|eso mismo)\b/.test(s) && last)
    cues.push('Retoma un detalle concreto del intercambio anterior solo si está claro. Si no tienes contexto suficiente, pregunta o reconoce la duda sin inventar.')

  if (/\b(solo queria|te cuento|me paso|resulta que|ayer|hoy|al final|termine|por fin|me salio)\b/.test(s))
    cues.push('Reacciona primero al detalle más humano o llamativo de la anécdota. No la conviertas en una lista de consejos ni en una tarea.')

  if (/\b(elige|prefieres|opinas|dame la razon|te gusta|estas de acuerdo)\b/.test(s))
    cues.push('Da una opinión concreta y natural. Si discrepas, dilo con tacto y explica brevemente por qué; no respondas con neutralidad automática.')

  if (/\b(estoy ocupado|tengo que trabajar|tengo cosas que hacer|me voy|ahora vuelvo|luego hablamos)\b/.test(s))
    cues.push('Respeta su tiempo sin retenerlo ni dramatizar. Una despedida cálida y breve basta; no pidas que vuelva ni hagas sentir obligación.')

  if (s.length < 16)
    cues.push('Si el mensaje es muy corto, responde con una reacción breve que encaje; no añadas contexto inventado.')

  const starts = replies.map(reply => norm(reply).split(/\s+/).slice(0, 3).join(' ')).filter(start => start.length > 5)
  if (starts.length && starts.at(-1) === starts.at(-2))
    cues.push('El arranque reciente ya se repitió. Cambia la construcción de la frase; no sustituyas una muletilla repetida por otra.')

  const recentQuestions = replies.slice(-3).filter(reply => /[?？]/.test(reply)).length
  if (recentQuestions >= 2 || /[?？]$/.test(last))
    cues.push('Ya hubo preguntas recientes. Esta respuesta debe cerrar con una afirmación o reacción, salvo que preguntar sea imprescindible.')

  const recentFillers = replies.slice(-3).join(' ').toLowerCase()
  if (/\b(uhmm|umm|ay|aa|jsjs|xd|siii)\b/.test(recentFillers))
    cues.push('Deja descansar las muletillas y risas que ya aparecieron hace poco. No uses emojis por inercia.')

  if (replies.length >= 2 && replies.slice(-2).every(reply => reply.length > 100))
    cues.push('La conversación viene de respuestas largas. Esta vez prioriza una intervención ligera y más breve.')

  return { guide: cues.join(' ') }
}
