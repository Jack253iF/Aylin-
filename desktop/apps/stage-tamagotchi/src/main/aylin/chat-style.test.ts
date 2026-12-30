import { describe, expect, it } from 'vitest'
import { chatStyle } from './chat-style.mjs'

describe('Aylin conversational writing style', () => {
  it('keeps the approved soft, delicate voice in casual conversation', () => {
    const result = chatStyle('hola', [], false, true)
    expect(result.guide).toContain('voz suave, dulce, delicada')
    expect(result.guide).toContain('no a una plantilla')
  })

  it('gives a concrete natural direction for casual what-are-you-doing questions', () => {
    const result = chatStyle('qué haces', [], false, true)
    expect(result.guide).toContain('uhmm nada interesante la verdad :)')
    expect(result.guide).toContain('No uses «aquí ando»')
  })

  it('avoids repeating recent fillers and question-shaped endings', () => {
    const result = chatStyle('qué tal?', [
      { role: 'assistant', content: 'uhmm, ¿y tú qué haces?' },
      { role: 'assistant', content: 'ay, ¿qué pasó después?' },
    ], false, true)
    expect(result.guide).toContain('Deja descansar las muletillas')
    expect(result.guide).toContain('Esta respuesta debe cerrar con una afirmación')
  })

  it('does not force casual character styling onto serious messages', () => {
    const result = chatStyle('estoy muy triste y no quiero consejos', [], false, true)
    expect(result.sensitive).toBe(true)
    expect(result.guide).toContain('sin bromas')
  })

  it('keeps practical tasks clear instead of over-stylizing them', () => {
    const result = chatStyle('explícame cómo configuro esto paso a paso', [], false, true)
    expect(result.task).toBe(true)
    expect(result.guide).toContain('no fuerces el estilo casual')
  })

  it('respects the casual-style setting being disabled', () => {
    const result = chatStyle('hola', [], false, false)
    expect(result.guide).toBe('Usa español cuidado, cercano y directo.')
  })
})
