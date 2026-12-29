import { desktopEngine } from './opensky-desktop.mjs'
import { openSky } from './opensky'
import { setupAgency } from './agency.mjs'
import { safeStorage, shell } from 'electron'
import { agencyAction, skyDriver } from '../../shared/aylin'
import { setupPresence } from './presence'
import { setupSocial } from './social'
import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { isAbsolute, join } from 'node:path'
import { defineInvokeHandler } from '@moeru/eventa'
import { createContext } from '@moeru/eventa/adapters/electron/main'
import { app, dialog, ipcMain, session } from 'electron'
import { cutoff, expression, aylinForget, aylinRemember, aylinSettings, aylinState } from '../../shared/aylin'
import { Mind } from './mind.mjs'
import { lightweight, studio } from './proxy.mjs'

// Start Ollama only if there is no local server. No shell, no visible console,
// no model download; stop only the server instance that Aylin herself created.
function ensureOllama() {
  let quitting = false
  let owned: ReturnType<typeof spawn> | undefined
  app.once('before-quit', () => {
    quitting = true
    if (owned && !owned.killed) owned.kill()
  })
  void (async () => {
    try {
      const response = await fetch('http://127.0.0.1:11434/api/version', { signal: AbortSignal.timeout(900) })
      if (response.ok) return
    }
    catch { /* not running yet */ }
    if (quitting || process.platform !== 'win32') return
    const installed = join(process.env.LOCALAPPDATA ?? '', 'Programs', 'Ollama', 'ollama.exe')
    owned = spawn(existsSync(installed) ? installed : 'ollama.exe', ['serve'], {
      shell: false, windowsHide: true, stdio: 'ignore',
      env: { ...process.env, OLLAMA_HOST: '127.0.0.1:11434', OLLAMA_NO_CLOUD: '1', OLLAMA_KV_CACHE_TYPE:process.env.OLLAMA_KV_CACHE_TYPE||'q8_0', OLLAMA_NUM_PARALLEL:'1', OLLAMA_MAX_LOADED_MODELS:'1', OLLAMA_CONTEXT_LENGTH: process.env.OLLAMA_CONTEXT_LENGTH || '4096' },
    })
    owned.once('error', () => { owned = undefined })
    owned.once('exit', () => { owned = undefined })
  })().catch(() => { /* the native connection settings report unavailable Ollama */ })
}

export async function startAylinLocal() {
  // This guard applies to the app's Chromium network requests; OS tools and Ollama have their own network policies.
  const nativeFetch = globalThis.fetch.bind(globalThis)
  globalThis.fetch = (input, init) => {
    const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url)
    if (['http:', 'https:'].includes(url.protocol) && !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname))
      return Promise.reject(new Error('Aylin local: conexión externa deshabilitada.'))
    return nativeFetch(input, { ...init, redirect: 'error' })
  }
  const ses = session.defaultSession
  await ses.setProxy({ mode: 'direct' })
  ses.webRequest.onBeforeRequest((details, callback) => {
    const url = new URL(details.url)
    if (url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname) && url.port === '11434' && ['/v1/models', '/v1/chat/completions'].includes(url.pathname)) {
      callback({ redirectURL: 'http://127.0.0.1:8765' + url.pathname + url.search })
      return
    }
    const remote = ['http:', 'https:', 'ws:', 'wss:'].includes(url.protocol)
      && !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)
    callback({ cancel: remote })
  })
  const dataFile=join(app.getPath('exe'),'..','aylin-home.txt')
  const folder=existsSync(dataFile) ? readFileSync(dataFile,'utf8').trim() : homedir()
  if(!isAbsolute(folder))throw Error('Ruta de datos de Aylin inválida.')
  const dir = join(folder, '.aylin')
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  const mind = new Mind(join(dir, 'memoria.sqlite'))
  const social = setupSocial(mind)
  const approve=async(message:string,detail:string)=>
    (await dialog.showMessageBox({title:'Aylin · OpenSky',message,detail,buttons:['Cancelar','Aceptar'],cancelId:0,defaultId:0})).response===1
  const sky=openSky(join(app.getPath('userData'),'opensky'),approve)
  const desktop=desktopEngine(join(app.getPath('userData'),'sky'),nativeFetch,approve)
  let blocked:()=>boolean=()=>true
  let cancel:()=>void=()=>{}
  const jobs=setupAgency(mind,nativeFetch,shell,safeStorage,()=>cancel(),()=>blocked())
  const cancelPresence = setupPresence(mind, social.say, social.connected, async(goal,signal,model)=>{
    if(goal.startsWith('/pc ')){
      const wanted=model&&model!=='auto'?model:mind.c.modelo==='auto'?mind.lastModel:mind.c.modelo
      return desktop.run(goal.slice(4),wanted,signal)
    }
    return sky.run(goal,signal,jobs.think,mind.c.openSky,mind.c.openSky?await desktop.helper():undefined)
  },{...jobs,textOnly:social.textOnly})
  cancel=cancelPresence
  blocked=cancelPresence.blocked
  app.once('before-quit',jobs.close)
  const secret = randomBytes(32).toString('hex')
  const server = studio(mind, secret, undefined, social.begin, social.hear, social.warm, cancelPresence.desktop)
  server.listen(8765, '127.0.0.1')
  try {
    await once(server, 'listening')
  }
  catch (error) {
    dialog.showErrorBox('Aylin', 'No se pudo iniciar la memoria local. Cierra la versión anterior de Aylin y vuelve a abrirla.\n' + String(error))
    mind.db.close()
    app.quit()
    throw error
  }
  ensureOllama()
  // A fresh in-process secret is never displayed or persisted. Only Electron requests get it.
  ses.webRequest.onBeforeSendHeaders({ urls: ['http://127.0.0.1:8765/*'] }, (details, callback) => {
    const headers = { ...details.requestHeaders }
    for (const name of Object.keys(headers)) {
      if (name.toLowerCase() === 'authorization') delete headers[name]
    }
    headers.Authorization = 'Bearer ' + secret
    callback({ requestHeaders: headers })
  })
  const context = createContext(ipcMain).context
  const snapshot = () => ({ config: mind.c, ...mind.state(), reflections: mind.reflections() })
  defineInvokeHandler(context, agencyAction, q=>{
    if(!['search','permissions','status','stop','pc','save','connect','disconnect','key','preview','approve','verify','discard'].includes(q.op))throw Error('Acción desconocida.')
    return jobs.handle(q)
  })
  defineInvokeHandler(context, skyDriver, op=>{
    if(!['status','install','update'].includes(op))throw Error('Operación desconocida')
    return desktop.manage(op)
  })
  defineInvokeHandler(context, aylinState, snapshot)
  defineInvokeHandler(context, cutoff, ()=>mind.c.leerVoz && social.active() ? mind.c.corteVoz : 0)
  defineInvokeHandler(context, expression, q=>mind.expression(String(q.text).slice(0,1000)))
  defineInvokeHandler(context, aylinSettings, (p) => { cancelPresence(); if (p.modelo) mind.lastModel = undefined; mind.settings(p); if (!mind.c.leerVoz) social.cancel(); return snapshot() })
  defineInvokeHandler(context, aylinForget, (id) => { cancelPresence(); mind.forget(id); return snapshot() })
  defineInvokeHandler(context, aylinRemember, ({ kind, text }) => {
    if (!mind.c.memoria || !['recuerdo', 'entorno'].includes(kind) || (kind === 'entorno' && !mind.c.percepción) || typeof text !== 'string' || !text.trim())
      throw new Error('Comprueba los ajustes de privacidad y el texto.')
    if(!mind.add(text, lightweight(text), kind))throw Error('No se guardó. Retira posibles datos privados o credenciales del recuerdo.')
    return snapshot()
  })
  app.once('before-quit', () => {
    server.close()
    server.closeAllConnections()
  })
}
