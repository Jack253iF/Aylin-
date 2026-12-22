import type { AylinConfig, AylinState } from '../../shared/aylin'
export function eligible(c: AylinConfig, events: AylinState['events'], now: number, last: number, idle: number): boolean
