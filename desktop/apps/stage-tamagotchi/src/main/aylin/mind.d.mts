import type { DatabaseSync } from 'node:sqlite'
import type { AylinConfig, AylinState } from '../../shared/aylin'
export class Mind {
  constructor(path?: string)
  db: DatabaseSync
  active: number
  epoch: number
  lastModel?: string
  scene: { text: string, until: number } | null
  project(now?:number,manual?:boolean): {topic:string,step:number,prompt:string,after:number}|undefined
  finish(project:object,raw:unknown): string
  safeIdea(text:string):boolean
  clearWorkshop():void
  nextIdea(): {source:number,topic:string,stage:string,context:object} | undefined
  reflect(id: number, text: string, t?:number, project?:object, shared?:boolean): void
  expression(text:string): {gesture:string, intensity:number}
  reflections(): AylinState['reflections']
  c: AylinConfig
  state(): Omit<AylinState, 'config' | 'reflections'>
  settings(p: Partial<AylinConfig>): void
  add(text: string, analysis: Record<string, unknown>, kind: string): boolean|undefined
  forget(id: number | 'all'): void
}
