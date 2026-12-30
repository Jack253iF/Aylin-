import test from 'node:test'
import assert from 'node:assert/strict'
import { Mind } from '../desktop/apps/stage-tamagotchi/src/main/aylin/mind.mjs'
import { eligible, readTone, recall } from '../desktop/apps/stage-tamagotchi/src/main/aylin/episodes.mjs'
const now = new Date(2026,4,14,15).getTime()
test('groups turns into episodes and retrieves both sides',()=>{
 const m=new Mind()
 m.add('construimos el telescopio',{reply:'Vamos a probarlo'},'charla',now-86400000)
 m.add('lo conseguí',{},'charla',now-86300000)
 m.add('hola',{},'charla',now)
 const s=m.state()
 assert.equal(s.episodes.length,2)
 assert.equal(s.episodes[1].count,2)
 assert.ok(recall(s.events,'¿qué hicimos ayer?',now).some(row=>row.includes('Vamos a probarlo')))
})
test('forget and retention remove derived thoughts',()=>{
 const m=new Mind()
 m.add('marte');m.reflect(1,'pregunta')
 m.forget(1);assert.equal(m.reflections().length,0)
 m.settings({retención:20});m.add('otro');m.reflect(2,'pensamiento')
 for(let i=0;i<21;i++)m.add('más')
 assert.equal(m.reflections().length,0)
})
test('quiet time, absence, distress and cooldown block unsolicited messages',()=>{
 const m=new Mind()
 m.settings({autonomía:true,iniciativaLibre:true})
 assert.ok(eligible(m.c,[],now,0,35))
 for(const idle of [0,310])assert.ok(!eligible(m.c,[],now,0,idle))
 assert.ok(!eligible(m.c,[],now,now-200,30))
 assert.ok(!eligible(m.c,[],new Date(2026,4,14,23).getTime(),0,20))
 m.add('necesito silencio',{},'charla',now-600000)
 assert.ok(!eligible(m.c,m.state(now).events,now,0,50))
})
test('emotion and temporary scene are bounded',()=>{
 const m=new Mind()
 assert.equal(readTone('no estoy triste'),'alivio')
 m.add('estoy triste')
 assert.match(m.prompt('hola'),/sin bromas ni diagnósticos/)
 m.scene={text:'Editor de imágenes',until:Date.now()+10000}
 assert.match(m.prompt('qué ves'),/Editor de imágenes/)
 m.scene.until=0
 assert.doesNotMatch(m.prompt('qué ves'),/Editor de imágenes/)
})


test('emotional weight ranks only matching memories',()=>{
 const now=Date.now()
 const base={t:now,kind:'charla',text:'Proyecto Marte',topics:[],tone:'neutral',mood:{}}
 const events=[
  {...base,id:'neutral'},
  {...base,id:'emocional',tone:'juego',mood:{alegría:0.6}},
  {...base,id:'sin-relacion',text:'Jardinería',tone:'juego',mood:{alegría:0.9}}
 ]
 const ids=recall(events,'Marte',now).map(row=>row[0])
 assert.deepEqual(ids,['emocional','neutral'])
})
