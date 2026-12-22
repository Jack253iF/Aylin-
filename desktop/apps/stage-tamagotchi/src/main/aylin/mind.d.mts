import type { DatabaseSync } from 'node:sqlite'
import type { AylinConfig, AylinState } from '../../shared/aylin'
export class Mind {
  constructor(path?: string)
  db: DatabaseSync
  c: AylinConfig
  state(): Omit<AylinState, 'config'>
  settings(p: Partial<AylinConfig>): void
  add(text: string, analysis: Record<string, unknown>, kind: string): void
  forget(id: number | 'all'): void
}
