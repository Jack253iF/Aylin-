// Only the latest, explicit user utterance can request local interaction.
export function desktopIntent(raw,openSky=false){
  if(typeof raw!=='string'||raw.length>420||/[\p{Cc}\p{Cf}]/u.test(raw))return
  const s=raw.trim().replace(/^(?:ayl[ií]n[, ]+)?(?:por favor[, ]+)?[¿¡]?/iu,'').trim()
  const instruction=s.replace(/^(?:usa|utiliza|controla) (?:(?:mi|el|la) )?(?:pc|ordenador|computadora|equipo)(?:,? y|,| para)\s+/iu,'')
  if(openSky&&/^(?:opensky[, ]+|controla mi pantalla[, ]+)/iu.test(s)){
    const goal=s.replace(/^(?:opensky[, ]+|controla mi pantalla[, ]+)/iu,'').trim()
    if(goal)return {op:'control',goal:'/pc '+goal}
  }
  const tabs=instruction.match(/^(?:abre|abrir|ábreme|crea|crear|abr[eí]me)(?: (una|dos|tres|cuatro|cinco|[1-5]))?(?: nuevas?)? pestaña(s?)(?: nuevas?)?(?: (?:en (?:el )?)?(navegador|chrome|edge|firefox))?[.!?]*$/iu)
  if(tabs){
    const count=({una:1,dos:2,tres:3,cuatro:4,cinco:5})[tabs[1]?.toLowerCase()]||Number(tabs[1])||(tabs[2]?2:1)
    return {op:'control',goal:'/tabs '+count+' '+(tabs[3]||'navegador').toLowerCase()}
  }
  if(/^(?:abre|abrir|ábreme) (?:el )?(?:navegador|chrome|edge|firefox)[.!?]*$/iu.test(instruction))
    return {op:'control',goal:'/tabs 1 '+instruction.replace(/[.!?]+$/u,'').split(' ').at(-1).toLowerCase()}
  if(openSky&&s!==instruction)return {op:'control',goal:'/pc '+instruction}
  if(openSky&&/^(?:abre|cambia a|vuelve a|desplázate|desplazate|haz scroll|escribe en|cierra la pestaña|pulsa la tecla|copia de|pega en|mueve el cursor)\b/iu.test(s))return {op:'control',goal:'/pc '+s}
  const objective=s.match(/^(?:\/pc|en esta ventana,?)\s+(.{1,240})$/iu)
  if(objective&&openSky)return {op:'control',goal:'/pc '+objective[1]}
  const explicit=s.match(/^\/(ver|controles|pulsar|señalar)(?:\s+(.+))?$/iu)
  if(explicit){
    const op=({ver:'look',controles:'inspect',pulsar:'control',señalar:'point'})[explicit[1].toLowerCase()]
    const goal=explicit[2]?.trim()||''
    if(op==='inspect'&&goal)return
    return {op,goal}
  }
  if(/^(?:qu[eé] (?:ves|hay|aparece|dice|est[aá] pasando) en (?:mi|la) (?:pantalla|computadora|pc|ventana)|(?:mira|observa|analiza|lee|describe) (?:lo que (?:hay|aparece) en )?(?:mi|la) (?:pantalla|ventana|computadora|pc)|(?:puedes )?ver mi pantalla|puedes (?:mirar|analizar) mi pantalla)\b/iu.test(s))
    return {op:'look',goal:s}
  if(openSky&&/^(?:(?:puedes )?(?:mirar|revisar|analizar|observar) (?:qué|que) (?:está|esta) pasando aquí|mira qué está pasando aquí|mira que esta pasando aqui|revisa esta ventana|analiza esta ventana|qué tengo abierto|que tengo abierto)[?.!]*$/iu.test(s))
    return {op:'look',goal:s}
  if(openSky&&/^(?:abre|inicia|lanza) (?:el )?(?:navegador|chrome|edge|firefox) y (?:busca|investiga|entra a) (.{2,220})[.!?]*$/iu.test(s))
    return {op:'control',goal:'/pc '+s}
  if(openSky&&/^(?:(?:creo que )?(?:deberíamos|deberiamos|podrías|podrias|puedes) )?(?:organizar|ordenar|revisar|buscar|abrir|mover) (?:estos|los|mis) (?:archivos|documentos|carpetas|ventanas|programas)(?:\b|$)/iu.test(s))
    return {op:'control',goal:'/pc '+s}
  if(openSky&&/^(?:(?:(?:puedes|podrías|podrias|quiero que|necesito que|me ayudas a) )?(?:mirar|revisar|analizar|observar|leer) (?:esto|este error|esta ventana|la pantalla|qué tengo abierto|que tengo abierto)|(?:mira|revisa|analiza) (?:esto|este error|esta ventana)|(?:comprueba|comprueba si) (?:tengo abierto|está abierto|esta abierto))[?.!]*$/iu.test(s))
    return {op:'look',goal:s}
  if(openSky&&/^(?:(?:puedes|podrías|podrias|quiero que|necesito que|me ayudas a) )?(?:abrir|abre|abras|abres|cerrar|cierra|cierres|buscar|busca|busques|organizar|organiza|organices|ordenar|ordena|ordenes|mover|mueve|muevas|copiar|copia|copies|pegar|pega|pegues|escribir|escribe|escribas|cambiar|cambia|cambies|descargar|descarga|descargues|instalar|instala|instales)\b/iu.test(s))
    return {op:'control',goal:'/pc '+s}
  if(/^(?:enumera|lista|mu[eé]strame|qu[eé]) (?:los )?(?:botones|controles)(?: visibles| hay| de (?:la|esta) ventana| en pantalla)*[?.!]*$/iu.test(s))return {op:'inspect',goal:''}
  const action=s.match(/^(pulsa|presiona|señala|haz clic en|haz click en) (?:el )?(?:bot[oó]n|control|elemento) (.{1,100}?)\s*[.!?]*$/iu)
  if(action)return {op:(/^pulsa|^presiona/i.test(action[1])||(openSky&&/^haz/i.test(action[1])))?'control':'point',goal:action[2].replace(/^[«“"]|[»”"]$/g,'').trim()}
}
export function localReply(res,stream,model,text){
  const head={id:'chatcmpl-local-'+Date.now(),created:Math.floor(Date.now()/1000),model}
  const message={role:'assistant',content:text}
  if(!stream){
    res.writeHead(200,{'Content-Type':'application/json'})
    return res.end(JSON.stringify({...head,object:'chat.completion',choices:[{index:0,message,finish_reason:'stop'}]}))
  }
  res.writeHead(200,{'Content-Type':'text/event-stream'})
  for(const [delta,finish_reason] of [[message,null],[{},'stop']])
    res.write('data: '+JSON.stringify({...head,object:'chat.completion.chunk',choices:[{index:0,delta,finish_reason}]})+'\n\n')
}
