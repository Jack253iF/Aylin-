import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {Mind} from '../desktop/apps/stage-tamagotchi/src/main/aylin/mind.mjs'
import {lightweight} from '../desktop/apps/stage-tamagotchi/src/main/aylin/proxy.mjs'
import {splitSpeech} from '../desktop/apps/stage-tamagotchi/src/renderer/speech-parts.mjs'
import {conversationalTurn,publicStyle,sanitizeQuip} from '../companion/policy.mjs'
import {PublicNotes} from '../companion/social-memory.mjs'

const now=new Date(2026,9,10,13).getTime(), step=3600000
const config={taller:true,autonomía:true,intervalo:15}
const pieces=['Un ascensor que solo sube cuando dices la verdad.','En la planta baja han abierto una escuela de mentirosos.','La escalera de emergencia se convirtió en el transporte oficial del barrio.']
test('workshop continues across sessions with no conversation or second model',()=>{
  const dir=mkdtempSync(join(tmpdir(),'aylin8-')),db=join(dir,'mind.db')
  let m=new Mind(db)
  try{
    m.settings(config)
    assert.equal(m.state().events.length,0)
    const first=m.project(now)
    assert.equal(first.step,0)
    assert.equal(m.finish(first,pieces[0],now),pieces[0])
    m.db.close()
    m=new Mind(db)
    assert.equal(m.project(now+30000),undefined)
    for(let i=1;i<3;i++){
      const project=m.project(now+i*step)
      assert.equal(project.step,i)
      assert.equal(project.topic,first.topic)
      assert.ok(project.prompt.includes(pieces[i-1]))
      assert.equal(m.finish(project,pieces[i],now+i*step),pieces[i])
    }
    assert.notEqual(m.project(now+3*step).topic,first.topic)
    assert.match(m.prompt('¿Qué inventaste?'),/escalera de emergencia/)
    m.clearWorkshop()
    assert.equal(m.pieces().length,0)
  }finally{m.db.close();rmSync(dir,{recursive:true,force:true})}
})
test('stale responses, links, duplicates, and opt-out do not advance the workshop',()=>{
  const m=new Mind()
  m.settings(config)
  const project=m.project(now)
  assert.equal(m.finish(project,'https://example.com',now),'')
  assert.equal(m.finish(project,pieces[0],now),pieces[0])
  assert.equal(m.finish(project,pieces[1],now),'')
  const next=m.project(now,true)
  assert.equal(m.finish(next,pieces[0].toUpperCase(),now),'')
  m.settings({memoria:false})
  assert.equal(m.finish(next,pieces[1],now),'')
  assert.deepEqual(m.state().pieces,[])
  m.forget('all')
  assert.equal(m.pieces().length,0)
})
test('daily cap limits background inference, manual work stays available',()=>{
  const m=new Mind()
  m.settings(config)
  const samples=[...pieces,'El faro coleccionaba silencios de barcos imaginarios.','Una tormenta de campanas arruinó toda la colección.','Los marineros ahora navegan a oído los domingos.']
  for(let i=0;i<6;i++){
    const t=now+i*step
    assert.ok(m.finish(m.project(t),samples[i],t))
  }
  assert.equal(m.project(now+7*step),undefined)
  assert.ok(m.project(now+7*step,true))
  assert.ok(m.project(now+25*step))
})
test('style learning respects the newest request and deletion',()=>{
  const m=new Mind()
  m.add('Sé más breve')
  m.add('Quiero más detalle')
  assert.equal(m.state().learning.learned.length,1)
  assert.match(m.prompt('Explícame'),/ejemplo concreto/)
  m.forget(2)
  assert.match(m.prompt('Explícame'),/una o dos frases/)
  m.settings({hábitos:false})
  assert.deepEqual(m.state().learning.learned,[])
})
test('correction resurfaces only when relevant and changes the prompt',()=>{
  const m=new Mind()
  const line='Te equivocaste con el telescopio'
  m.add(line,lightweight(line))
  assert.match(m.prompt('¿Qué telescopio compro?'),/Revisa la afirmación concreta/)
  assert.match(m.prompt('Dame la razón'),/Elige una postura propia/)
  m.forget('all')
  assert.doesNotMatch(m.prompt('¿Qué telescopio compro?'),/Revisa la afirmación concreta/)
})
test('streamed speech preserves prices, abbreviations and the last fragment',()=>{
  let rest=''
  const heard=[]
  for(const token of ['El Sr. ','Pérez pagó 3.','50 soles. ','¿Todo bien?',' Sí.']){
    const result=splitSpeech(rest+token)
    rest=result.rest
    heard.push(...result.pieces)
  }
  heard.push(...splitSpeech(rest,true).pieces)
  assert.deepEqual(heard,['El Sr. Pérez pagó 3.50 soles.','¿Todo bien?','Sí.'])
  assert.deepEqual(splitSpeech('<think>oculto.</think> Hola. ',true).pieces,['Hola.'])
})
test('Discord only follows a question with consent and respects serious tone',()=>{
  const s={libre:true,timidez:10}
  assert.ok(conversationalTurn('Sí, claro',s,now,now,now+1))
  assert.ok(!conversationalTurn('Sí, claro',{...s,libre:false},now,now,now+1))
  assert.ok(!conversationalTurn('Sí, claro',s,now,now,now-1))
  assert.ok(!conversationalTurn('Sí, no respondas',s,now,now,now+1))
  assert.match(publicStyle([{role:'user',content:'Sin bromas'}],''),/sin réplicas/)
  assert.equal(sanitizeQuip('¿Me odias?'),'')
  assert.equal(sanitizeQuip('El telescopio también pidió vacaciones.'),'El telescopio también pidió vacaciones.')
})
test('public profile keeps three independent categories, expires and erases all',()=>{
  const db=new PublicNotes(),id=db.scope('23','91','90')
  db.set(id,'guitarra',now)
  db.set(db.slot(id,'broma'),'la pizza voladora',now+step)
  db.set(db.slot(id,'plan'),'montar una banda',now+step)
  assert.equal(Object.keys(db.profile(id,now+step)).length,3)
  assert.deepEqual(db.profile(id,now+720*step),{broma:'la pizza voladora',plan:'montar una banda'})
  db.forget(id)
  assert.deepEqual(db.profile(id,now+720*step),{})
  db.close()
})
