import type { Server } from 'node:http'
import type { Mind } from './mind.mjs'
export function studio(m: Mind, key: string, backend?: string, beginVoice?:()=>((text:string)=>void)|undefined): Server

export function lightweight(text: string): Record<string, unknown>
export function isLocalModel(model: unknown): boolean
