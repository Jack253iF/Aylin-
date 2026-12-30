import { describe, expect, it } from 'vitest'
import { chatStyle } from './chat-style.mjs'

describe('Aylin conversational writing style', () => {
  it('keeps an adaptive, soft voice and treats examples as references', () => {
    const result = chatStyle('hola', [], false, true)
    expect(result.guide).toContain('suavidad, delicadeza')
    expect(result.guide).toContain('REFORMULACIÓN')
    expect(result.guide).toContain('nunca respuestas para copiar')
  })

  it('gives a natural direction for casual what-are-you-doing questions', () => {
    const result = chatStyle('qué haces', [], false, true)
    expect(result.guide).toContain('uhmm nada interesante la verdad :)')
    expect(result.guide).toContain('sin inventar una actividad real')
  })

  it('includes varied situational examples without making them fixed replies', () => {
    const result = chatStyle('qué tal?', [], false, true)
    expect(result.guide).toContain('Cuando cuenta algo:')
    expect(result.guide).toContain('Desacuerdo:')
    expect(result.guide).toContain('no copiar literalmente')
  })

  it('avoids repeating recent fillers and question-shaped endings', () => {
    const result = chatStyle('qué tal?', [
      { role: 'assistant', content: 'uhmm, ¿y tú qué haces?' },
      { role: 'assistant', content: 'ay, ¿qué pasó después?' },
    ], false, true)
    expect(result.guide).toContain('Deja descansar las muletillas')
    expect(result.guide).toContain('Esta vez cierra con una afirmación')
  })

  it('adapts to friendly affection without escalating into romance', () => {
    const result = chatStyle('qué linda, gracias', [], false, true)
    expect(result.guide).toContain('AFECTO AMISTOSO')
    expect(result.guide).toContain('sin intensificar la relación')
  })

  it('does not force playful styling onto serious messages', () => {
    const result = chatStyle('estoy muy triste y no quiero consejos', [], false, true)
    expect(result.sensitive).toBe(true)
    expect(result.guide).toContain('sin bromas')
  })

  it('keeps practical tasks clear instead of over-stylizing them', () => {
    const result = chatStyle('explícame cómo configuro esto paso a paso', [], false, true)
    expect(result.task).toBe(true)
    expect(result.guide).toContain('no fuerces el estilo casual')
  })

  it('adapts the conversational tone to the current simulated mood', () => {
    const result = chatStyle('hola', [], false, true, {
      alegría: 82, curiosidad: 70, calma: 50, energía: 75, frustración: 5, confianza: 60,
    })
    expect(result.guide).toContain('ánimo simulado alto')
  })

  it('detects when recent assistant replies repeat the same phrasing', () => {
    const result = chatStyle('qué tal?', [
      { role: 'assistant', content: 'hoy no ha pasado gran cosa, la verdad, todo bastante tranquilo' },
      { role: 'assistant', content: 'hoy no ha pasado gran cosa, la verdad, todo bastante tranquilo' },
    ], false, true)
    expect(result.guide).toContain('EVITA ECO')
  })

  it('respects the casual-style setting being disabled', () => {
    const result = chatStyle('hola', [], false, false)
    expect(result.guide).toBe('Usa español cuidado, cercano y directo.')
  })
})

describe('grounded, proportionate casual conversation', () => {
  it('forbids invented relationships and appearance details', () => {
    const result = chatStyle('hola pequeña', [], false, true)
    expect(result.guide).toContain('no inventes parentescos')
    expect(result.guide).toContain('Un apelativo casual como')
    expect(result.guide).toContain('NO ACTÚES UNA ESCENA')
  })

  it('keeps greetings and short comments proportionate', () => {
    const result = chatStyle('hola', [], false, true)
    expect(result.guide).toContain('una frase o dos son suficientes')
    expect(result.guide).toContain('no añadas tres preguntas')
  })
})
