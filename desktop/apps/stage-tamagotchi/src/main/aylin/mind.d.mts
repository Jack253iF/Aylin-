import type { DatabaseSync } from 'node:sqlite'
import type { AylinConfig, AylinState } from '../../shared/aylin'
export class Mind {
  constructor(path?: string)
  db: DatabaseSync
  active: number
  epoch: number
  lastModel?: string
  scene: { text: string, until: number } | null
  reflect(id: number, text: string): void
  reflections(): AylinState['reflections']
  c: AylinConfig
  state(): Omit<AylinState, 'config' | 'reflections'>
  settings(p: Partial<AylinConfig>): void
  add(text: string, analysis: Record<string, unknown>, kind: string): void
  forget(id: number | 'all'): void
}
