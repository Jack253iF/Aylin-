import {spawn,execFile} from 'node:child_process'
import {createHash} from 'node:crypto'
import {promisify} from 'node:util'
import {join,dirname} from 'node:path'
import {mkdir,mkdtemp,readFile,writeFile,rename,rm,access} from 'node:fs/promises'
import {pipeline} from 'node:stream/promises'
import {createWriteStream} from 'node:fs'
import {setTimeout as wait} from 'node:timers/promises'
import {isLocalModel} from './proxy.mjs'
import {selectModel} from './conversation.mjs'

const pinned='092e73f1ffbb65c25d993932897c1a9cabb53350'
const sha=data=>createHash('sha256').update(data).digest('hex')
export function needsApproval(input){
  const text=typeof input==='string'?input.trim().toLowerCase():''
  if(!text||text.length>420||/[\p{Cc}\p{Cf}]/u.test(text))return true
  if(/\b(borra|borrar|elimina|eliminar|delete|remove|mueve|mover|copia|copiar|pega|pegar|escribe|escribir|envia|enviar|publica|publicar|compra|comprar|paga|pagar|transfiere|transferir|instala|instalar|descarga|descargar|ejecuta|ejecutar|terminal|powershell|cmd|contraseña|clave|token|guarda|guardar|sobrescribe|formatea|desinstala|acepta|confirma|busca|buscar|navega|navegar|entra|entrar)\b/u.test(text))return true
  return !/^(?:abre|abrir|inicia|lanza|cambia a|vuelve a|mira|observa|revisa|analiza|lee|describe|comprueba|lista|muestra|enumera|haz scroll|despl[aá]zate)\b/u.test(text)
}
// Preserve OpenSky's command handler, focus checks, review UI, workflows and input guard.
export function adapt(source){
  function insert(anchor,replacement){
    if(source.split(anchor).length!==2)throw Error('Cambió la interfaz de OpenSky. Conservé el motor anterior.')
    source=source.replace(anchor,()=>replacement)
  }
  insert('    packagedWhisper();',`    const job=JSON.parse(fs.readFileSync(process.env.AYLIN_JOB,"utf8"))
    config={...config,onboarded:true,provider:"ollama",model:job.model,models:{ollama:job.model},language:"es",automaticUpdates:false,localVoice:false}
    globalThis.aylinReport=(kind,data)=>{
      if(!globalThis.aylinStarted)return
      const text=typeof data==="string"?data:data?.text||data?.title||""
      const dest=process.env.AYLIN_JOB+".result"
      if(!fs.existsSync(dest)&&["done","note","reply","missed"].includes(kind)){
        fs.writeFileSync(dest+".tmp",JSON.stringify({kind,text:String(text).slice(0,1000)}))
        fs.renameSync(dest+".tmp",dest)
      }
    }`)
  insert('function end(kind, data) {','function end(kind, data) {\n  globalThis.aylinReport?.(kind,data);')
  insert('    if (!waylandOnly) login.repair();','    // Aylin controls the process lifetime.')
  insert('      barReady = true;',`      barReady = true;
      if(job.input){
        bar.showInactive()
        setTimeout(()=>{
          globalThis.aylinStarted=true
          ipcMain.emit("command",{sender:bar.webContents,senderFrame:bar.webContents.mainFrame},job.input)
        },400)
        return
      }`)
  insert('const provider = () =>\n  config.provider || availableKey(config, providerEnv) || "chatgpt";','const provider = () => "ollama";')
  insert('    model: modelSettings(config, providerEnv)[mode],','    model: config.model,')
  insert('function write(next) {',`function write(next) {
  next={...next,provider:"ollama",model:config.model,models:{ollama:config.model},automaticUpdates:false};`)
  return source
}
export function desktopEngine(root,net,confirm){
  const manifest=join(root,'engine.json')
  let changing=false,phase='',child
  async function current(){
    const r=JSON.parse(await readFile(manifest,'utf8'))
    if(!/^engine-[a-zA-Z0-9]+$/.test(r.folder))throw Error('Perfil inválido.')
    const dir=join(root,r.folder)
    const exe=join(dir,'node_modules/electron/dist/electron.exe')
    await access(exe)
    if(sha(await readFile(join(dir,'app/main.js')))!==r.hash)throw Error('El motor cambió.')
    return {...r,dir,exe}
  }
  async function manage(op){
    if(process.platform!=='win32')throw Error('Esta instalación requiere Windows x64.')
    const old=await current().catch(()=>null)
    if(op==='status')return phase||(old?'Instalado · OpenSky Desktop '+old.version+' · '+old.commit.slice(0,8):'Falta instalar OpenSky Desktop')
    if(changing||child)throw Error('OpenSky está ocupado.')
    changing=true
    let dir
    try{
      let commit=pinned
      if(op==='update'){
        const res=await net('https://api.github.com/repos/saadkamal/opensky/commits/main',{redirect:'error',signal:AbortSignal.timeout(20000)})
        if(!res.ok)throw Error('GitHub HTTP '+res.status)
        commit=(await res.json()).sha
        if(!/^[0-9a-f]{40}$/.test(commit))throw Error('Revisión inválida.')
        if(old?.commit===commit)return 'Instalado · Ya tienes la última revisión.'
      }
      if(!await confirm('¿Instalar OpenSky Desktop?', 'saadkamal/opensky · '+commit+' · Descarga el proyecto, Electron y dependencias npm. Ejecuta código externo en este PC. '+(commit===pinned?'':'Esta actualización puede no haberse probado con Aylin.')))return 'Cancelado.'
      await mkdir(root,{recursive:true})
      dir=await mkdtemp(join(root,'engine-'))
      const command=async(exe,args,timeout=60000)=>promisify(execFile)(exe,args,{cwd:dir,windowsHide:true,timeout,maxBuffer:8000000})
      phase='Descargando el proyecto de GitHub'
      const res=await net('https://codeload.github.com/saadkamal/opensky/tar.gz/'+commit,{redirect:'error',signal:AbortSignal.timeout(240000)})
      if(!res.ok)throw Error('GitHub HTTP '+res.status)
      const file=join(dir,'source.tgz')
      await pipeline(res.body,createWriteStream(file))
      await command(join(process.env.SystemRoot||'C:/Windows','System32','tar.exe'),['-xzf',file,'--strip-components','1'])
      await rm(file)
      const entry=join(dir,'app/main.js')
      const source=await readFile(entry,'utf8')
      const lock=await readFile(join(dir,'package-lock.json'))
      if(commit===pinned&&(sha(source)!=='b89c7e5781ad35e4ebe82e813a056b39411bfdf76c1dca44e9f413f53d1cffe9'||sha(lock)!=='d536e6e09d037359f261256ee5bc1b229a7aa65c8b2482dd59e8bb73985ed204'))throw Error('Fuente o dependencias incorrectas.')
      const pkg=JSON.parse(await readFile(join(dir,'package.json'),'utf8'))
      if(pkg.main!=='app/main.js'||pkg.name!=='opensky')throw Error('Proyecto incompatible.')
      const patched=adapt(source)
      await writeFile(entry,patched)
      phase='Comprobando Node y npm'
      const node=(await command('node.exe',['-p','process.execPath'])).stdout.trim()
      await command(node,['--check',entry])
      phase='Instalando dependencias con npm'
      await command(node,[join(dirname(node),'node_modules/npm/bin/npm-cli.js'),'ci','--ignore-scripts','--include=dev','--include=optional','--no-audit','--no-fund'],600000)
      phase='Preparando Electron y controles de Windows'
      await command(node,['node_modules/electron/install.js'],420000)
      await command(node,['scripts/windows-helper.js'])
      await command(node,['-e','require("koffi");require("./app/local-vision");require("electron")'])
      await access(join(dir,'node_modules/electron/dist/electron.exe'))
      const helper=sha(await readFile(join(dir,'vendor/controls/win-'+process.arch+'/opensky-controls.exe')))
      const tmp=join(dir,'ready.json')
      await writeFile(tmp,JSON.stringify({folder:dir.slice(root.length+1),hash:sha(patched),helper,commit,version:pkg.version}))
      await rename(tmp,manifest)
      dir=undefined
      if(old)await rm(old.dir,{recursive:true,force:true}).catch(()=>{})
      return 'Instalado · OpenSky Desktop '+pkg.version+' · '+commit.slice(0,8)
    }catch(e){
      throw Error((phase||'OpenSky')+' · '+String(e.message).slice(0,220))
    }finally{
      if(dir)await rm(dir,{force:true,recursive:true}).catch(()=>{})
      phase='';changing=false
    }
  }
  async function run(input,wanted,signal){
    if(changing||child)throw Error('OpenSky está ocupado.')
    const engine=await current().catch(()=>{throw Error('Instala OpenSky Desktop desde Control del PC. El lector anterior solo reconoce botones.')})
    const res=await net('http://127.0.0.1:11434/api/tags',{signal,redirect:'error'})
    const models=(await res.json()).models.filter(isLocalModel)
    const model=(!wanted||wanted==='auto'?selectModel(models,'auto'):models.find(m=>m.name===wanted||m.name===wanted+':latest'))?.name
    if(!model)throw Error('Selecciona un modelo local disponible en Ollama.')
    signal.throwIfAborted()
    if(needsApproval(input)&&!await confirm('¿Dar a OpenSky el control para esta tarea?',input+'\nModelo local: '+model+' · Puede capturar la pantalla, cambiar de aplicación, hacer clic y escribir. Supervisa la tarea. Para cancelar usa Detener o Ctrl+Mayús+F9.'))return 'Cancelado.'
    const tmp=await mkdtemp(join(root,'task-'))
    const job=join(tmp,'input.json')
    try{
      await writeFile(job,JSON.stringify({model,input}))
      const env={...process.env,AYLIN_JOB:job}
      for(const k of Object.keys(env))if(/^(ELECTRON_RUN_AS_NODE|NODE_OPTIONS|OPENSKY_|OLLAMA_HOST)|API_KEY|TOKEN|SECRET/i.test(k))delete env[k]
      signal.throwIfAborted()
      const proc=child=spawn(engine.exe,['--user-data-dir='+join(root,'profile'),engine.dir],{cwd:engine.dir,env,stdio:'ignore',windowsHide:true,signal})
      let error
      proc.on('error',e=>{error=e})
      while(proc.exitCode===null&&proc.signalCode===null&&!error){
        await wait(180,undefined,{signal})
        const data=await readFile(job+'.result','utf8').catch(()=>null)
        if(data){
          const r=JSON.parse(data)
          return 'OpenSky · '+(r.text|| (r.kind==='done'?'Secuencia terminada. Comprueba el resultado.':'No se confirmó la acción.'))
        }
      }
      throw Error('OpenSky se cerró sin confirmar la tarea. Comprueba la instalación.')
    }finally{
      if(child&&!child.killed&&child.exitCode===null)child.kill()
      child=undefined
      await rm(tmp,{recursive:true,force:true}).catch(()=>{})
    }
  }
  async function helper(){
    const e=await current().catch(()=>null)
    if(!e)return
    const path=join(e.dir,'vendor/controls/win-'+process.arch+'/opensky-controls.exe')
    if(sha(await readFile(path))!==e.helper)throw Error('Reinstala el motor de OpenSky.')
    return path
  }
  return {manage,run,helper}
}
