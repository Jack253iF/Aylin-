import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { adaptiveSocialPrompt } from '../companion/discord-text.mjs'

const settings = {
  edad: 15,
  timidez: 48,
  picardía: 42,
  independencia: 60,
  rasgos: { humor: 65 },
  franqueza: 72,
  ocurrencias: 48,
  mood: { alegría: 82, curiosidad: 70, calma: 55, energía: 72, frustración: 8, confianza: 54 },
}

test('Discord uses the same adaptive Aylin voice and situational examples', () => {
  const prompt = adaptiveSocialPrompt(settings, [], 'qué haces')
  assert.match(prompt, /REFORMULACIÓN/)
  assert.match(prompt, /nunca respuestas para copiar/)
  assert.match(prompt, /uhmm nada interesante la verdad/)
  assert.match(prompt, /sin inventar una actividad real/)
  assert.match(prompt, /ánimo simulado alto/)
})

test('Discord style varies when recent assistant messages used the same fillers', () => {
  const history = [
    { role: 'assistant', content: 'uhmm, ¿y tú qué haces?' },
    { role: 'assistant', content: 'ay, ¿qué pasó después?' },
  ]
  const prompt = adaptiveSocialPrompt(settings, history, 'qué tal?')
  assert.match(prompt, /Deja descansar las muletillas/)
  assert.match(prompt, /Esta vez cierra con una afirmación/)
})

test('Discord keeps serious conversations out of the playful voice', () => {
  const prompt = adaptiveSocialPrompt(settings, [], 'estoy triste y no quiero bromas')
  assert.match(prompt, /sin bromas/)
  assert.match(prompt, /Prioriza el contenido y el cuidado/)
})

test('Discord prompt changes with the simulated mood', () => {
  const calm = adaptiveSocialPrompt({
    ...settings,
    mood: { alegría: 30, curiosidad: 40, calma: 82, energía: 30, frustración: 10, confianza: 40 },
  }, [], 'hola')
  assert.match(calm, /calma alta y energía baja/)
})

test('standalone Discord style module stays synchronized with desktop chat style', () => {
  const desktop = readFileSync(new URL('../desktop/apps/stage-tamagotchi/src/main/aylin/chat-style.mjs', import.meta.url), 'utf8')
  const companion = readFileSync(new URL('../companion/chat-style.mjs', import.meta.url), 'utf8')
  assert.equal(companion, '// Runtime copy for the standalone companion/Discord process.\n// Keep behavior synchronized with desktop/apps/stage-tamagotchi/src/main/aylin/chat-style.mjs.\n' + desktop)
})

test('Discord avoids invented relationships and overlong greeting replies',()=>{
  const prompt=adaptiveSocialPrompt(settings,[],'hola pequeña')
  assert.match(prompt,/No inventes parentescos/)
  assert.match(prompt,/Un apodo no define una relación/)
  assert.match(prompt,/una frase natural suele bastar/)
})
