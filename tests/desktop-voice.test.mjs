import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import {Mind} from '../desktop/apps/stage-tamagotchi/src/main/aylin/mind.mjs'

// Exercise the desktop IPC handler with missing companion files and a fake Windows process.
test('desktop test works without the Python environment, passes UTF-8 as data and reports audio failures',async()=>{
  const dir=new URL('../desktop/apps/stage-tamagotchi/src/main/aylin/',import.meta.url)
  const source=stripTypeScriptTypes(readFileSync(new URL('social.ts',dir),'utf8'))
    .replace(/^import .* from ['"](?:electron|node:fs|node:child_process|@moeru[^'"]+|\.\.\/\.\.\/shared\/aylin)['"];?$/gm,'')
    .replace('./playback.mjs',new URL('playback.mjs',dir).href)
  const doubles=`
    import {EventEmitter} from 'node:events'
    import {PassThrough} from 'node:stream'
    export let invoke
    export const calls=[]
    export const result={code:0}
    const defineInvokeHandler=(_,__,fn)=>{invoke=fn},createContext=()=>({}),ipcMain={},social={}
    const app={getPath:()=>'/portable/Aylin.exe',once(){}},existsSync=()=>false
    function spawn(exe,args,opts){
      const proc=Object.assign(new EventEmitter(),{stdout:new PassThrough(),stderr:new PassThrough(),stdin:new PassThrough()})
      proc.stdin.on('data',data=>calls.push({exe,args,opts,text:Buffer.from(String(data),'base64').toString()}))
      proc.stdin.on('finish',()=>proc.emit('close',result.code))
      return proc
    }
  `
  const runtime=await import('data:text/javascript,'+encodeURIComponent(doubles+source))
  const m=new Mind()
  m.settings({vozNatural:true,leerVoz:true})
  const desktop=runtime.setupSocial(m)
  const check=await runtime.invoke({op:'test'})
  assert.match(check.voiceStatus,/Windows.*Kokoro.*Piper/)
  assert.equal(runtime.calls.length,1)
  const input='¡Qué tal, David! $env:HOME'
  await desktop.begin()(input)
  const call=runtime.calls.at(-1)
  assert.equal(call.opts.windowsHide,true)
  assert.ok(call.exe.endsWith('powershell.exe'))
  assert.equal(call.text,input)
  assert.doesNotMatch(Buffer.from(call.args.at(-1),'base64').toString('utf16le'),/David/)
  runtime.result.code=1
  const bad=await runtime.invoke({op:'test'})
  assert.match(bad.voiceStatus,/No se pudo reproducir/)
  m.db.close()
})
