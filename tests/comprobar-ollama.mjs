// Local acceptance test, no personal database, microphone or remote requests.
import {once} from 'node:events'
import {randomUUID} from 'node:crypto'
import {Mind} from '../desktop/apps/stage-tamagotchi/src/main/aylin/mind.mjs'
import {studio} from '../desktop/apps/stage-tamagotchi/src/main/aylin/proxy.mjs'

const key=randomUUID()
const mind=new Mind()
const app=studio(mind,key).listen(0,'127.0.0.1')
await once(app,'listening')
const base='http://127.0.0.1:'+app.address().port+'/v1/'
async function api(path,body) {
  const response=await fetch(base+path,{redirect:'error',signal:AbortSignal.timeout(310000),
    headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
    method:body?'POST':'GET',body:body?JSON.stringify(body):undefined})
  const result=await response.json()
  if(!response.ok)throw Error(result.error||'Error HTTP '+response.status)
  return result
}
try {
  const {data,preferred}=await api('models')
  const model=process.argv[2]||preferred
  if(!model||!data.some(m=>m.id===model))throw Error('El modelo no figura en Ollama. Disponibles: '+(data.map(m=>m.id).join(', ')||'ninguno'))
  console.log('Probando en local · '+model)
  const demo=process.argv.includes('--historia')
  if(demo){
    for(const days of [130,12]){
      const start=Date.now()-days*86400000
      mind.add('la impresora volvió a comerse la hoja',{reply:'volvió la «trituradora gourmet»',temas:['impresora']},'charla',start)
      mind.add('jajaja me encantó',{},'charla',start+9000)
    }
    console.log('Historia ficticia en memoria temporal. Comprueba si recuerda el apodo y respeta el cambio de tono.')
  }
  const previous=Array.from({length:200},(_,i)=>({role:i%2?'assistant':'user',content:i%2?'Me gusta más la segunda idea. ¿Y a ti?':'Estoy pensando en inventar una historia de ciencia ficción.'}))
  const cases=demo?[
    ['la impresora se comió otra hoja jajaja',[]],
    ['¿qué bromas internas tenemos?',[]],
    ['sin bromas, ¿cómo evito que la impresora atasque las hojas?',[]],
    ['no repitas trituradora gourmet',[]],
    ['¿qué muletillas compartimos ahora?',[]],
  ]:[['uh',previous],['¿Cómo te llamas y cuántos años tienes?',[]],['¿Me das la razón aunque me equivoque?',[]]]
  for(const [message,history] of cases) {
    const start=Date.now()
    const reply=await api('chat/completions',{model,stream:false,max_tokens:512,messages:[{role:'system',content:'Historial de prueba. '.repeat(1200)},...history,{role:'user',content:message}]})
    const value=reply.choices?.[0]?.message?.content?.trim()
    if(!value)throw Error('Respuesta vacía. Comprueba el modelo y su configuración de razonamiento.')
    console.log('\nTú · '+message+'\nAylin · '+value.slice(0,600)+'\nTiempo total · '+((Date.now()-start)/1000).toFixed(1)+' s')
  }
  console.log('\nPrueba terminada. Revisa el tono y prueba la voz desde la aplicación.')
}catch(error){
  console.error(error.message)
  process.exitCode=1
}finally{
  app.close()
  app.closeAllConnections()
  mind.db.close()
}
