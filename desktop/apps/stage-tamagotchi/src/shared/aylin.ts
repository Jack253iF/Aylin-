import { defineInvokeEventa } from '@moeru/eventa'

export interface AylinConfig {
  openSky:boolean
  ensayos:boolean
  ausente:boolean
  taller: boolean
  corteVoz: number
  carácter: Record<string,number>
  bromasDiscord: boolean
  textoLibreDiscord:boolean
  iniciativaDiscord: boolean
  ideasPrivadas: boolean
  iniciativaLibre: boolean
  visionInicio: boolean
  edad:number
  estiloVivo:boolean
  chatInformal:boolean
  muestras:string
  vozWindows:boolean
  vozQwen: boolean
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
  revision:{label:string,phase:string,votes:number,attempts:number,guide:string}
  ritmo:string
  firma:{phrase:string,source:number,days:number,likes:number,stage:string}[]
  learning: {
    learned:{name:string,rule:string,source:number}[]
    errors:{source:number,t:number,topics:string[]}[]
    links:{topic:string,days:number,anchor:string}[]
  }
  pieces:{id:number,created:number,topic:string,step:number,body:string}[]
  life: {
    stance: string
    mixed: Record<string,number>
    bold: number
    gesture: string
    initiative: number
    latest: number
    lastSignal: string
    weekly: {name:string,days:number}[]
    projects: {name:string,stage:string,days:number}[]
    journal: {source:number,t:number,count:number,summary:string}[]
    open: {name:string,t:number}[]
  }
  insights: {
    stance: string
    preferences: string[]
    changes: { trait: string, days: number, shift: number }[]
    routines: { topic: string, period: string, days: number, recent: number, active: boolean }[]
    arcs: { topic: string, first: number, last: number, days: number, source: number }[]
  }
  episodes: { start: number, count: number, summary: string, topics: string[], tone: string }[]
  reflections: { source: number, created: number, thought: string, topic?: string, stage?: string, shared?: number }[]
  config: AylinConfig
  current: Record<string, number>
  mood: Record<string, number>
  interests: string[]
  habits: { h: number, days: number }[]
  events: { id: number, kind: string, t: number, text: string, tone?: string, reply?: string, note: string, question: string }[]
}
export const skyDriver=defineInvokeEventa<string,'status'|'install'|'update'>('eventa:invoke:aylin:opensky')
export const aylinState = defineInvokeEventa<AylinState>('eventa:invoke:aylin:state')
export const aylinSettings = defineInvokeEventa<AylinState, Partial<AylinConfig>>('eventa:invoke:aylin:settings')
export const aylinForget = defineInvokeEventa<AylinState, number | 'all'>('eventa:invoke:aylin:forget')

export const aylinRemember = defineInvokeEventa<AylinState, { kind: 'recuerdo' | 'entorno', text: string }>('eventa:invoke:aylin:remember')
export interface SocialState {
  status: string
  textStatus?:string
  textChannel?:string
  textChannels?:{id:string,name:string}[]
  transcript?:string
  voiceStatus?:string
  joined: boolean
  bot: string
  selected: string
  channels: { id: string, name: string }[]
}
export const social = defineInvokeEventa<SocialState, {
  op: 'textChannel' | 'login' | 'invite' | 'setup' | 'watch' | 'join' | 'leave' | 'off' | 'state' | 'test' | 'read' | 'interrupt'
  token?: string
  channel?: string
  mode?: 'ask' | 'auto' | 'manual'
  text?: string
}>('eventa:invoke:aylin:social')
export const presence = defineInvokeEventa<string, { op: 'look' | 'pause' | 'reflect' | 'point' | 'control' | 'inspect' | 'create' | 'clearWorkshop' | 'status', goal?: string }>('eventa:invoke:aylin:presence')

export const expression = defineInvokeEventa<{gesture:string, intensity:number}, {text:string}>('eventa:invoke:aylin:expression')
export const cutoff = defineInvokeEventa<number>('eventa:invoke:aylin:cutoff')

export interface AgencyState {
  research?:{sources:{url:string,snippet:string}[],summary:string}
  pc:boolean
  busy:boolean
  enabled:boolean
  web:boolean
  topics:string
  hours:number
  mode:'auto'|'draft'|'review'
  next:number
  user:string
  brave:boolean
  status:string
  items:{id:string,topic:string,text:string,created:number,stage:string,user:string,remote?:string,sources:{url:string,snippet:string}[]}[]
}
export interface AgencyRequest {
  query?:string
  op:'search'|'permissions'|'status'|'stop'|'pc'|'save'|'connect'|'disconnect'|'key'|'preview'|'approve'|'verify'|'discard'
  id?:string
  client?:string
  key?:string
  value?:boolean
  topics?:string
  hours?:number
  enabled?:boolean
  web?:boolean
  mode?:string
}
export const agencyAction=defineInvokeEventa<AgencyState,AgencyRequest>('eventa:invoke:aylin:agency')
