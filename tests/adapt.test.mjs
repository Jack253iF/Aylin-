import test from 'node:test'
import assert from 'node:assert/strict'
import { Mind } from '../desktop/apps/stage-tamagotchi/src/main/aylin/mind.mjs'
import { stopRequest, cadence, phrases } from '../companion/policy.mjs'
const now = new Date(2026,10,22,19).getTime()
const day = 86400000
function conversation(m,d,offset=0) {
  m.add('jajaja el telescopio',{temas:['jajaja','seguimos','telescopio','telescopio']},'charla',now-d*day-offset)
}
test('repetition in one session or a different time slot is insufficient',()=>{
  const m=new Mind()
  for(let i=0;i<12;i++) conversation(m,3)
  conversation(m,2,10*3600000)
  conversation(m,1)
  assert.deepEqual(m.state(now).insights.routines,[])
  conversation(m,0)
  const {routines,arcs,changes}=m.state(now).insights
  assert.deepEqual(routines,[{topic:'telescopio',period:'noche',days:3,recent:3,active:true}])
  assert.equal(arcs[0].days,4)
  assert.equal(changes[0].days,4)
  assert.equal(m.state(now+11*day).insights.routines.length,0)
  m.forget(15)
  assert.equal(m.state(now).insights.routines.length,0)
})
test('consent is needed at collection and read time',()=>{
  const m=new Mind()
  m.settings({hábitos:false})
  conversation(m,3)
  m.settings({hábitos:true})
  conversation(m,2); conversation(m,1)
  assert.equal(m.state(now).insights.routines.length,0)
  conversation(m,0)
  m.settings({hábitos:false,diario:false})
  const s=m.state(now).insights
  assert.deepEqual([...s.routines,...s.changes,...s.arcs],[])
})
test('later corrections replace preferences, forgetting removes derived state',()=>{
  const m=new Mind()
  m.add('me gusta el café',{},'charla',now-day)
  m.add('ya no me gusta el café.',{},'charla',now)
  assert.deepEqual(m.state(now).insights.preferences,['ya no me gusta el café'])
  m.forget('all')
  assert.deepEqual(m.state(now).insights.preferences,[])
})
test('relief attenuates previous frustration and forgetting reverses that change',()=>{
  const m=new Mind()
  for(let i=0;i<6;i++)m.add('mal',{ánimo:{frustración:1}},'charla',now)
  const previous=m.state(now).mood.frustración
  m.add('ya estoy bien',{},'charla',now)
  assert.ok(m.state(now).mood.frustración<previous/2)
  m.forget(7)
  assert.equal(m.state(now).mood.frustración,previous)
})
test('speech pacing and decimal punctuation',()=>{
  assert.deepEqual(phrases('¡Hola! ¿Cuesta 3.50 soles? Sí.'),['¡Hola!','¿Cuesta 3.50 soles?','Sí.'])
  assert.equal(cadence('¡Sí!',134),135)
  assert.equal(cadence('Te escucho',76),75)
})

test('Discord distinguishes a stop request from a question',()=>{
  assert.ok(stopRequest('Aylin, silencio.'))
  assert.ok(stopRequest('Ailín para por favor'))
  assert.ok(!stopRequest('Aylin, ¿para qué sirve?'))
})
