import test from 'node:test'
import assert from 'node:assert/strict'
import { Mind } from '../desktop/apps/stage-tamagotchi/src/main/aylin/mind.mjs'
import { bank, indexExamples } from '../desktop/apps/stage-tamagotchi/src/main/aylin/style-bank.mjs'
function create(){
  const mind=new Mind()
  mind.example=bank(new URL('../Dialogos-Aylin.txt',import.meta.url))
  return mind
}
test('chat adapts to recent assistant phrasing, questions and fillers',()=>{
  const m=create()
  const history=[
    {role:'assistant',content:'uhmm, ¿y ahora qué hacemos? jsjs'},
    {role:'assistant',content:'uhmm, ¿y ahora qué hacemos? jsjs'},
  ]
  const prompt=m.prompt('oe',history)
  assert.match(prompt,/REFORMULACIÓN/)
  assert.match(prompt,/Esta vez cierra con una afirmación/)
  assert.match(prompt,/Deja descansar las muletillas/)
  assert.match(prompt,/EVITA ECO/)
  assert.doesNotMatch(prompt,/siesta|temprano en la mañana/)
  assert.doesNotMatch(m.prompt('oe'),/Ya hubo preguntas recientes/)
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
  assert.doesNotMatch(m.prompt('oe'),/personalizado|EJEMPLOS ORIENTATIVOS/)
  assert.match(m.prompt('oe'),/español cuidado, cercano y directo/)
  m.settings({chatInformal:true})
  assert.match(m.prompt('oe'),/personalizado/)
})
test('casual style avoids forced slang and repeated emoji',()=>{
  const prompt=create().prompt('qué haces')
  assert.match(prompt,/no uses la misma muletilla/i)
  assert.match(prompt,/no fuerces una emoción/i)
  assert.match(prompt,/no se copian literalmente/i)
})
test('fuzzy style retrieval avoids repetitive preference templates',()=>{
  const examples=indexExamples('gustos|te gusta la pizza|me quedo con la masa fina.\ncharla|qué opinas de mí|tienes una curiosidad difícil de ignorar')
  assert.equal(examples('me encanta la pizza'),'')
  assert.match(examples('te gusta la pizza'),/masa fina/)
})

test('casual style rejects invented family ties, appearance and scene details',()=>{
  const prompt=create().prompt('hola pequeña')
  assert.match(prompt,/no inventes que el interlocutor es tu hermano/)
  assert.match(prompt,/Un apodo no define una relación/)
  assert.match(prompt,/No escribas más de dos frases/)
})
