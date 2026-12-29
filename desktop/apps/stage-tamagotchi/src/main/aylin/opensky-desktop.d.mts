export function desktopEngine(root:string,net:typeof fetch,confirm:(title:string,detail:string)=>Promise<boolean>):{
  helper:()=>Promise<string|undefined>
  manage:(op:'install'|'update'|'status')=>Promise<string>
  run:(input:string,wanted:string|undefined,signal:AbortSignal)=>Promise<string>
}
