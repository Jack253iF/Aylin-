import type { AylinConfig, AylinState } from '../../shared/aylin'
export function eligible(c: AylinConfig, events: AylinState['events'], now: number, last: number, idle: number, away?:boolean): boolean

export function smallChange(a:Uint8Array,b:Uint8Array): boolean
