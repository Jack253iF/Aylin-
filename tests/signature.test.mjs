import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {Mind} from '../desktop/apps/stage-tamagotchi/src/main/aylin/mind.mjs'
import {spoken} from '../companion/policy.mjs'
import {playback} from '../desktop/apps/stage-tamagotchi/src/main/aylin/playback.mjs'
const day=86400000
function session(m,t,feedback='jajaja me encantó'){
  m.add('otra vez la impresora se comió la hoja',{reply:'volvió la «trituradora gourmet»',temas:['impresora']},'charla',t)
  m.add(feedback,{reply:'sí'},'charla',t+15000)
}
test('months, restart, topical callback, boundaries, retirement and erasure',t=>{
  const dir=mkdtempSync(join(tmpdir(),'firma-'))
  const path=join(dir,'test.sqlite')
  let m=new Mind(path)
  t.after(()=>{m.db.close();rmSync(dir,{recursive:true,force:true})})
  session(m,Date.now()-130*day)
  session(m,Date.now()-12*day)
  m.db.close()
  m=new Mind(path)
  assert.equal(m.state().firma[0].stage,'propia')
  assert.match(m.prompt('la impresora otra vez'),/Guiño opcional.*trituradora gourmet/)
  assert.match(m.prompt('¿qué dijiste de la trituradora?'),/respuesta.*trituradora gourmet/)
  for(const q of ['me siento mal por la impresora','cómo configuro la impresora','hola','sin bromas con la impresora'])
    assert.doesNotMatch(m.prompt(q),/Guiño opcional/)
  assert.doesNotMatch(m.prompt('impresora',[{role:'assistant',content:'trituradora gourmet'}]),/Guiño opcional/)
  m.add('sin bromas, necesito una respuesta seria')
  m.add('no repitas trituradora gourmet')
  assert.equal(m.state().firma[0].stage,'retirada')
  assert.doesNotMatch(m.prompt('impresora'),/Guiño opcional/)
  m.forget('all')
  assert.deepEqual(m.state().firma,[])
})
test('cooldown, opt out, retention, no feedback transfer after deletion',()=>{
  const m=new Mind()
  session(m,Date.now()-day)
  assert.doesNotMatch(m.prompt('impresora'),/Guiño opcional/)
  for(const k of ['estiloVivo','memoria','diario','chatInformal']){
    m.settings({[k]:false})
    assert.deepEqual(m.state().firma,[])
    m.settings({[k]:true})
  }
  assert.deepEqual(m.state(Date.now()+181*day).firma,[])
  m.forget(2)
  m.add('jajaja me encantó',{},'charla',Date.now()-day+30000)
  assert.deepEqual(m.state().firma,[])
  m.settings({retención:20})
  session(m,Date.now()-40000)
  for(let i=0;i<21;i++)m.add('hola')
  assert.deepEqual(m.state().firma,[])
})
test('situations repeated on different days can lead to a new nickname',()=>{
  const m=new Mind()
  for(const d of [6,3])m.add('la impresora atascada',{temas:['impresora']},'charla',Date.now()-day*d)
  assert.match(m.prompt('la impresora otra vez jajaja'),/inventa un apodo/)
  assert.doesNotMatch(m.prompt('la impresora otra vez en serio'),/inventa un apodo/)
})
test('no positive reinforcement for negative feedback or a private detail',()=>{
  const m=new Mind()
  session(m,Date.now()-5*day,'jajaja no me dio risa')
  assert.equal(m.state().firma[0].stage,'retirada')
  m.add('mi contraseña es privada',{reply:'«último intento»'})
  m.add('me encantó')
  assert.equal(m.state().firma.length,1)
})
test('speech spelling changes only audio paths',async()=>{
  assert.equal(spoken('JAJAJA 😭'),'Ja, ja.')
  assert.equal(spoken('dimeee XD 👀'),'dime')
  assert.equal(spoken('RTX 3060, 12 GB y 3.14.'),'RTX 3060, 12 GB y 3.14.')
  assert.equal(spoken('volvisteee 🥹'),'volviste')
  const calls=[]
  for(const vozWindows of [true,false]){
    const fn=async s=>calls.push(s)
    await playback(()=>({vozWindows,leerVoz:true}),fn,fn,()=>{},()=>{}).begin()('holaa jajaja')
  }
  assert.deepEqual(calls,['hola','hola'])
})
test('personal style learned from several days of explicit feedback yields to current tasks',()=>{
  const m=new Mind()
  for(const d of [30,8,3]){
    const time=Date.now()-day*d
    m.add('volví',{reply:'ya era hora'},'charla',time)
    m.add('así sí me gusta como respondes',{},'charla',time+1000)
    if(d!==3)assert.equal(m.state().ritmo,'')
  }
  assert.match(m.prompt('hola'),/reacciones cortas/)
  assert.doesNotMatch(m.prompt('explica la receta'),/reacciones cortas/)
  m.settings({hábitos:false})
  assert.equal(m.state().ritmo,'')
  m.settings({hábitos:true})
  m.forget(2)
  assert.equal(m.state().ritmo,'')
})
test('evidence for shared vocabulary respects opt-out, refusal and ownership',()=>{
  const m=new Mind()
  session(m,Date.now()-40*day)
  assert.match(m.prompt('¿qué bromas internas tenemos?'),/Expresiones compartidas.*trituradora gourmet/)
  m.add('sin bromas, necesito una respuesta seria')
  m.add('no repitas trituradora gourmet')
  assert.match(m.prompt('¿qué bromas internas tenemos?'),/Expresiones compartidas.*\[\]/)
  m.forget('all')
  m.add('di «trituradora gourmet»',{reply:'«trituradora gourmet»'})
  m.add('jajaja')
  assert.equal(m.state().firma.length,0)
})
