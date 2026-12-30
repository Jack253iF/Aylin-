import test from 'node:test'
import assert from 'node:assert/strict'
import { Mind } from '../desktop/apps/stage-tamagotchi/src/main/aylin/mind.mjs'
import { bank, indexExamples } from '../desktop/apps/stage-tamagotchi/src/main/aylin/style-bank.mjs'
function create(){
  const mind=new Mind()
  mind.example=bank(new URL('../Dialogos-Aylin.txt',import.meta.url))
  return mind
}
test('chat reacts to a short message and drops repeated questions and laughter',()=>{
  const m=create()
  const prompt=m.prompt('oe',[{role:'assistant',content:'jajaja ¿y ahora?'}])
  assert.match(prompt,/dimeee/)
  assert.match(prompt,/sin pregunta/)
  assert.match(prompt,/descansar las risas/)
  assert.doesNotMatch(prompt,/siesta|temprano en la mañana/)
  assert.doesNotMatch(m.prompt('oe'),/Ya preguntaste/)
})
test('serious and precise turns omit playful examples even with xd',()=>{
  const m=create()
  m.settings({muestras:'chiste de prueba'})
  for(const input of ['me siento solo xd','no quiero consejos','explícame este error','redacta una carta formal']){
    assert.doesNotMatch(m.prompt(input),/chiste de prueba|picar con cariño|improvisa una broma/)
  }
  assert.match(m.prompt('me siento solo xd'),/Evita bromas/)
  assert.match(m.prompt('cuéntame algo'),/chiste de prueba/)
})
test('informal register can be disabled without clearing preferences',()=>{
  const m=create()
  m.settings({chatInformal:false,muestras:'personalizado'})
  assert.doesNotMatch(m.prompt('oe'),/personalizado|dimeee|peruano suave/)
  m.settings({chatInformal:true})
  assert.match(m.prompt('oe'),/personalizado/)
})

test('casual style avoids forced slang and repeated emoji',()=>{
  const prompt=create().prompt('qué haces')
  assert.match(prompt,/no uses emojis/i)
  assert.match(prompt,/sin imitarlo de forma exagerada/i)
})

test('fuzzy style retrieval avoids repetitive preference templates',()=>{
  const examples=indexExamples('gustos|te gusta la pizza|me quedo con la masa fina.\ncharla|qué opinas de mí|tienes una curiosidad difícil de ignorar')
  assert.equal(examples('me encanta la pizza'),'')
  assert.match(examples('te gusta la pizza'),/masa fina/)
})
