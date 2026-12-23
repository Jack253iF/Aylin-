import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {Mind} from '../desktop/apps/stage-tamagotchi/src/main/aylin/mind.mjs'
import {lightweight} from '../desktop/apps/stage-tamagotchi/src/main/aylin/proxy.mjs'
import {encounter} from '../desktop/apps/stage-tamagotchi/src/main/aylin/life.mjs'
import {socialCommand,freeTurn,comeback} from '../companion/policy.mjs'
const now=new Date(2026,10,20,14).getTime(),day=86400000
const say=(m,text,t=now)=>m.add(text,lightweight(text),'charla',t)
test('directed emotion survives restart, fades with time, repairs and forgets',()=>{
  const dir=mkdtempSync(join(tmpdir(),'aylin-')), file=join(dir,'memory.sqlite')
  let m=new Mind(file)
  try{
    say(m,'Aylin, no sirves para nada',now-day)
    const sadness=m.state(now).life.mixed.tristeza
    assert.ok(sadness>15)
    m.db.close()
    m=new Mind(file)
    assert.equal(m.state(now).life.mixed.tristeza,sadness)
    assert.ok(m.state(now+day*7).life.mixed.tristeza<5)
    say(m,'Perdón, fui injusto contigo')
    const s=m.state(now).life
    assert.ok(s.mixed.tristeza<sadness/2 && s.mixed.alivio>0)
    m.forget(1)
    assert.equal(m.state(now).life.mixed.tristeza,0)
  }finally{m.db.close();rmSync(dir,{recursive:true,force:true})}
})
test('quotation, negation and honest disagreement are not attacks',()=>{
  for(const t of ['No eres inútil','Aylin, no estoy de acuerdo','Si te digo que eres inútil','«Eres una inútil»','Te equivocaste','Me dijo que te odio'])
    assert.equal(encounter(t).kind,'neutral')
  assert.ok(encounter('Aylin, te odio').weight>encounter('Eres pesada').weight)
})
test('mixed emotions, strength and avatar',()=>{
  const m=new Mind()
  m.add('Gracias por ayudarme')
  m.add('Eres una inútil')
  assert.equal(m.state().life.stance,'afectuosa pero dolida')
  assert.equal(m.expression('hola').gesture,'sad')
  assert.equal(m.expression('perdón').gesture,'happy')
  m.settings({carácter:{expresividad:0}})
  assert.equal(m.expression('¿cómo?').intensity,0)
})
test('shyness moderates pride, initiative and resistance',()=>{
  const m=new Mind()
  m.settings({carácter:{timidez:0,orgullo:100}})
  const a=m.state().life
  m.settings({carácter:{timidez:100}})
  const b=m.state().life
  assert.ok(b.mixed.orgullo<a.mixed.orgullo && b.initiative<a.initiative && b.bold<a.bold)
  assert.throws(()=>m.settings({carácter:{orgullo:123}}))
})
test('weekly habits count days, not repeated messages',()=>{
  const m=new Mind()
  for(const d of [14,14,7,1])say(m,'Me interesa la astronomía',now-d*day)
  assert.equal(m.state(now).life.weekly.length,0)
  say(m,'Me interesa la astronomía')
  assert.equal(m.state(now).life.weekly[0].days,3)
  m.settings({hábitos:false})
  assert.deepEqual(m.state(now).life.weekly,[])
})
test('projects progress on new evidence and deletion prunes derived records',()=>{
  const m=new Mind()
  m.settings({autonomía:true,filosófica:false})
  for(const [i,stage] of ['descubrir','contrastar','crear'].entries()){
    const t=now+i*day
    say(m,'El telescopio',t)
    const idea=m.nextIdea(t)
    assert.equal(idea.stage,stage)
    m.reflect(idea.source,'Nota '+i,t,idea,false)
    assert.equal(m.nextIdea(t),undefined)
  }
  assert.equal(m.reflections().length,3)
  m.forget('all')
  assert.equal(m.ideas().length,0)
  assert.equal(m.db.prepare('SELECT COUNT(*) AS n FROM projects').get().n,0)
})
test('personal plans, declined topics and privacy',()=>{
  const m=new Mind()
  m.settings({autonomía:true})
  say(m,'Mañana voy a probar el telescopio',now-day)
  assert.equal(m.nextIdea(now).stage,'retomar')
  say(m,'No me preguntes sobre el telescopio')
  assert.equal(m.nextIdea(now),undefined)
  m.settings({memoria:false})
  assert.equal(m.nextIdea(now),undefined)
  assert.doesNotMatch(m.prompt('hola'),/telescopio/)
})
test('Discord absolute stop, light protest, revocation and voluntary participation',()=>{
  assert.equal(socialCommand('Aylin, silencio absoluto.'),'hard')
  assert.equal(socialCommand('Ailín, cállate por favor'),'quiet')
  assert.equal(socialCommand('para qué sirve'),'')
  assert.equal(socialCommand('Aylin, deja de escucharme'),'revoke')
  const c={bromas:true,timidez:10,picardía:85,rebeldía:85,libre:true}
  assert.ok(comeback(c,0,now,.2))
  assert.equal(comeback({...c,timidez:95},0,now,0),'')
  assert.equal(comeback(c,now-30000,now,0),'')
  assert.ok(freeTurn('¿Qué opinas de esto?',c,0,now))
  assert.ok(!freeTurn('¿Qué opinas de esto?',c,now-100,now))
  assert.ok(!freeTurn('¿Qué opinas de esto?',{...c,libre:false},0,now))
})

import {PublicNotes} from '../companion/social-memory.mjs'
import {smallChange} from '../desktop/apps/stage-tamagotchi/src/main/aylin/episodes.mjs'
test('public notes isolated by bot, voice channel and person, reject sensitive content and expire',()=>{
  const notes=new PublicNotes()
  const scope=notes.scope('1','2','3')
  assert.equal(notes.set(scope,'mi clave es 555555',now),false)
  assert.equal(notes.set(scope,'me gusta el jazz',now),true)
  assert.equal(notes.get(scope,now),'me gusta el jazz')
  for(const ids of [['1','2','4'],['1','4','3'],['6','2','3']])assert.equal(notes.get(notes.scope(...ids),now),undefined)
  notes.forget(scope)
  assert.equal(notes.get(scope,now),undefined)
  notes.set(scope,'me gusta la astronomía',now)
  assert.equal(notes.get(scope,now+30*day),undefined)
  notes.close()
})
test('tiny screen changes skip inference, larger ones require new context',()=>{
  const a=Buffer.alloc(400),b=Buffer.alloc(400)
  b[0]=255
  assert.equal(smallChange(a,b),true)
  b.fill(100,0,40)
  assert.equal(smallChange(a,b),false)
})
test('long-run behavior shifts slowly and can be reversed',()=>{
  const m=new Mind()
  for(let i=6;i>=0;i--)say(m,'Eres pesada',now-day*i)
  const changed=m.state(now)
  assert.ok(changed.current.sociabilidad<m.c.rasgos.sociabilidad-3)
  assert.ok(changed.current.iniciativa<m.c.rasgos.iniciativa)
  m.forget('all')
  assert.equal(m.state(now).current.sociabilidad,m.c.rasgos.sociabilidad)
})
