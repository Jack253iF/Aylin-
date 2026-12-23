import { defineInvokeEventa } from '@moeru/eventa'

export interface AylinConfig {
  iniciativaLibre: boolean
  visionInicio: boolean
  vozNatural: boolean
  franqueza: number
  ocurrencias: number
  velocidad: number
  locutor: number
  leerVoz: boolean
  brevedad: number
  nombre: string
  vozInterior: string
  modelo: string
  rasgos: Record<string, number>
  ánimo: Record<string, number>
  evolución: number
  reactividad: number
  intensidad: number
  espontaneidad: number
  memoria: boolean
  análisisDetallado: boolean
  hábitos: boolean
  percepción: boolean
  filosófica: boolean
  diario: boolean
  autonomía: boolean
  desde: number
  hasta: number
  intervalo: number
  retención: number
}
export interface AylinState {
  insights: {
    stance: string
    preferences: string[]
    changes: { trait: string, days: number, shift: number }[]
    routines: { topic: string, period: string, days: number, recent: number, active: boolean }[]
    arcs: { topic: string, first: number, last: number, days: number, source: number }[]
  }
  episodes: { start: number, count: number, summary: string, topics: string[], tone: string }[]
  reflections: { source: number, created: number, thought: string }[]
  config: AylinConfig
  current: Record<string, number>
  mood: Record<string, number>
  interests: string[]
  habits: { h: number, days: number }[]
  events: { id: number, kind: string, t: number, text: string, tone?: string, reply?: string, note: string, question: string }[]
}
export const aylinState = defineInvokeEventa<AylinState>('eventa:invoke:aylin:state')
export const aylinSettings = defineInvokeEventa<AylinState, Partial<AylinConfig>>('eventa:invoke:aylin:settings')
export const aylinForget = defineInvokeEventa<AylinState, number | 'all'>('eventa:invoke:aylin:forget')

export const aylinRemember = defineInvokeEventa<AylinState, { kind: 'recuerdo' | 'entorno', text: string }>('eventa:invoke:aylin:remember')
export interface SocialState {
  status: string
  joined: boolean
  bot: string
  selected: string
  channels: { id: string, name: string }[]
}
export const social = defineInvokeEventa<SocialState, {
  op: 'login' | 'invite' | 'setup' | 'watch' | 'join' | 'leave' | 'off' | 'state' | 'test' | 'read' | 'interrupt'
  token?: string
  channel?: string
  mode?: 'ask' | 'auto' | 'manual'
  text?: string
}>('eventa:invoke:aylin:social')
export const presence = defineInvokeEventa<string, { op: 'look' | 'pause' | 'reflect' | 'point' | 'control' | 'status', goal?: string }>('eventa:invoke:aylin:presence')
