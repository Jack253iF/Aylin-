import type { AylinConfig } from '../../shared/aylin'
export function playback(config:()=>AylinConfig,local:(text:string,natural:boolean,qwen:boolean)=>Promise<unknown>,windows:(text:string)=>Promise<unknown>,stop:()=>void,report:(status:string)=>void):{begin(test?:boolean):(text:string)=>Promise<void>,cancel:()=>void,active:()=>boolean}
