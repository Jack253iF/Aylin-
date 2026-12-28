import type {AgencyRequest,AgencyState} from '../../shared/aylin'
import type {Mind} from './mind.mjs'
export function setupAgency(m:Mind,net:typeof fetch,shell:Electron.Shell,storage:Electron.SafeStorage,cancel:()=>void,blocked:()=>boolean):{
  think:(prompt:string,signal:AbortSignal)=>Promise<{index:unknown}>
  pc:()=>boolean
  busy:()=>boolean
  stop:()=>void
  close:()=>void
  handle:(q:AgencyRequest)=>Promise<AgencyState>
}
