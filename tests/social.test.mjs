import test from 'node:test'
import assert from 'node:assert/strict'
import { clean, decide, local, socialPrompt } from '../companion/policy.mjs'
import { Mind } from '../desktop/apps/stage-tamagotchi/src/main/aylin/mind.mjs'
import { isLocalModel } from '../desktop/apps/stage-tamagotchi/src/main/aylin/proxy.mjs'
test('Discord only joins automatically when authorized and accompanied',()=>{
  for(const [mode,expected] of [['auto','join'],['ask','ask'],['manual','skip']]){
    assert.equal(decide(mode,'a',true,'a',true),expected)
    assert.equal(decide(mode,'b',true,'a',true),'skip')
    assert.equal(decide(mode,'a',false,'a',true),'skip')
    assert.equal(decide(mode,'a',true,'a',false),'skip')
  }
})
test('public voice excludes private style notes, thoughts and control tags',()=>{
  const m=new Mind()
  m.settings({vozInterior:'SECRETO'})
  assert.ok(!socialPrompt(m.c).includes('SECRETO'))
  assert.equal(clean('<think>no</think><|ACT {}|>Hola'), 'Hola')
  assert.equal(clean('<think>privado'),'')
})
test('no cloud, no embeddings in chat picker',()=>{
  assert.equal(local({name:'abc:cloud',size:1}),false)
  assert.equal(isLocalModel({name:'nomic-embed-text',size:12}),false)
})
test('preferences and recent context respect privacy',()=>{
  const m=new Mind()
  m.add('el proyecto Marte')
  assert.match(m.prompt('¿y luego?'),/Marte/)
  m.settings({memoria:false,franqueza:90,ocurrencias:0})
  assert.doesNotMatch(m.prompt('¿y luego?'),/Marte/)
  assert.match(m.prompt('hola'),/criterio propio/)
  assert.throws(()=>m.settings({velocidad:136}))
})
import { lightweight } from '../desktop/apps/stage-tamagotchi/src/main/aylin/proxy.mjs'
test('explicit boundaries override humor preferences and initiative',()=>{
  const m=new Mind()
  m.settings({autonomía:true,ocurrencias:100})
  const request='No me hagas bromas, necesito silencio'
  m.add(request,lightweight(request))
  assert.ok(m.state().current.humor<65)
  assert.match(m.prompt('otro tema'),/Evita bromas/)
  assert.match(m.prompt('otro tema'),/sin añadir preguntas/)
  m.forget('all')
  assert.doesNotMatch(m.prompt('otro tema'),/Hace poco te pidieron/)
})
