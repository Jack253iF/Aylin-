import type { Mind } from './mind.mjs'
import type { SocialState } from '../../shared/aylin'
import { playback } from './playback.mjs'
import { existsSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { app, dialog, ipcMain, shell } from 'electron'
import { defineInvokeHandler } from '@moeru/eventa'
import { createContext } from '@moeru/eventa/adapters/electron/main'
import { social } from '../../shared/aylin'

export function setupSocial(mind: Mind) {
  const folder = join(app.getPath('exe'), '..', 'companion')
  const launch = () => spawn('node.exe', [join(folder, 'bridge.mjs')], { cwd: folder, windowsHide: true, stdio: 'pipe' })
  let child: ReturnType<typeof launch> | undefined
  let id = 0
  const empty = { status: 'Sin conexión', joined: false, bot: '', selected: '', channels: [] }
  let state: SocialState = empty
  const pending = new Map<number, (value?: { result?: SocialState, error?: string }) => void>()
  function start() {
    const proc = child = launch()
    function reset() {
      if (child !== proc) return
      child = undefined
      state = empty
      for (const finish of pending.values()) finish()
    }
    proc.once('error', reset)
    proc.once('exit', reset)
    proc.stdin.on('error', reset)
    proc.stderr.resume()
    createInterface({ input: proc.stdout }).on('line', (line) => {
      if (child !== proc) return
      try {
        const msg = JSON.parse(line)
        if (msg.ask) {
          void dialog.showMessageBox({ title: 'Aylin', message: '¿Me sumo a la charla en ' + msg.ask + '?', buttons: ['Sí, ven', 'Ahora no'], cancelId: 1, defaultId: 1 })
            .then(({ response }) => {
              if (child === proc) proc.stdin.write(JSON.stringify({ op: 'answer', ticket: msg.ticket, yes: response === 0 }) + '\n')
            })
        }
        else pending.get(msg.id)?.(msg)
      }
      catch { /* Ignore non-protocol output from dependencies. */ }
    })
    return proc
  }
  async function send(q:{op:string,audio?:string,token?:string,channel?:string,mode?:string,text?:string,natural?:boolean,qwen?:boolean}): Promise<SocialState> {
    if (q.op === 'setup' || q.op === 'invite') {
      if (q.op === 'invite' && !/^\d+$/.test(state.bot)) throw new Error('Conecta tu bot primero.')
      await shell.openExternal(q.op === 'setup' ? 'https://discord.com/developers/applications' : 'https://discord.com/oauth2/authorize?client_id=' + state.bot + '&scope=bot&permissions=3148800')
      return state
    }
    if (!child && ['state', 'off', 'leave', 'interrupt'].includes(q.op)) return state
    const proc = child ?? start()
    const c = mind.c
    const settings = { textoLibre:c.textoLibreDiscord,bromas:c.bromasDiscord, libre:c.iniciativaDiscord, timidez:c.carácter.timidez, picardía:c.carácter.picardía, rebeldía:c.carácter.rebeldía, independencia:c.carácter.independencia, edad:c.edad, modelo: c.modelo==="auto"?(mind.lastModel||"auto"):c.modelo, rasgos: { humor: c.rasgos.humor }, franqueza: c.franqueza, ocurrencias: c.ocurrencias, velocidad: c.velocidad, locutor: c.locutor, mood: mind.state().mood, qwen:q.qwen===true, natural: q.natural ?? c.vozNatural }
    const key = ++id
    const speaking = q.op === 'read' || q.op === 'test'
    const payload = { id: key, settings, audio:q.audio, op: speaking ? 'say' : q.op, token: q.op === 'login' ? q.token : undefined, channel: q.channel, mode: q.mode, text: q.op === 'test' ? '¡Hola! Soy Aylin. A ver, ¿qué te parece cómo sueno ahora?' : q.text?.slice(0, 1200) }
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => pending.get(key)?.(), 85000)
      pending.set(key, (msg) => {
        clearTimeout(timer)
        pending.delete(key)
        if (!msg || msg.error) return reject(new Error(msg?.error || 'No se pudo iniciar el módulo de voz y Discord. Revisa la instalación.'))
        if(q.op==='hear'||q.op==='warm')return resolve(msg.result??empty)
        if (!speaking && msg.result) state = msg.result
        resolve(state)
      })
      proc.stdin.write(JSON.stringify(payload) + '\n')
    })
  }
  const moodSync = setInterval(() => { if (child) void send({ op: 'sync' }).catch(() => {}) }, 15000)
  let voiceStatus='Sin pruebas de voz en esta sesión.'
  let native: ReturnType<typeof spawn> | undefined
  const windows=(text:string)=>new Promise<void>((resolve,reject)=>{
    // Fixed command. Speech text is supplied over stdin, never parsed as PowerShell.
    const script=`
      $ErrorActionPreference='Stop'
      Add-Type -AssemblyName System.Speech
      $s=New-Object System.Speech.Synthesis.SpeechSynthesizer
      try {
        $es=$s.GetInstalledVoices() | Where-Object { $_.Enabled -and $_.VoiceInfo.Culture.TwoLetterISOLanguageName -eq 'es' } | Select-Object -First 1
        if ($es) { $s.SelectVoice($es.VoiceInfo.Name) }
        $s.SetOutputToDefaultAudioDevice()
        $s.Speak([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String([Console]::In.ReadToEnd())))
      } finally { $s.Dispose() }`
    const exe=join(process.env.SystemRoot||'C:/Windows','System32','WindowsPowerShell','v1.0','powershell.exe')
    const ps=native=spawn(exe,['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(script,'utf16le').toString('base64')],{windowsHide:true,stdio:'pipe',timeout:85000})
    ps.stdout.resume()
    ps.stderr.resume()
    ps.stdin.on('error',reject)
    ps.once('error',reject)
    ps.once('close',code=>{
      if(native===ps)native=undefined
      if(code===0)resolve()
      else reject(new Error('Revisa la voz instalada y la salida de audio predeterminada de Windows.'))
    })
    ps.stdin.end(Buffer.from(text,'utf8').toString('base64'))
  })
  const audio=playback(()=>mind.c,async(text,natural,qwen)=>{
    if(!existsSync(join(folder,'env','Scripts','python.exe')))throw Error('Falta companion/env junto a Aylin.exe.')
    if(!existsSync(join(folder,qwen?'mi-voz.wav':natural?'kokoro-v1.0.onnx':'es_ES-sharvard-medium.onnx')))throw Error('Falta el archivo de la voz.')
    return send({op:'read',text,natural,qwen})
  },windows,()=>{
    native?.kill()
    if(child)void send({op:'interrupt'}).catch(()=>{})
  },msg=>{voiceStatus=msg})
  app.once('before-quit',()=>{clearInterval(moodSync);audio.cancel();child?.stdin.end()})
  defineInvokeHandler(createContext(ipcMain).context,social,async q=>{
    if(q.op==='interrupt'){audio.cancel();voiceStatus='Lectura detenida.'}
    else if(q.op==='test'){
      await audio.begin(true)('¡Hola! Soy '+mind.c.nombre+'. ¿Ahora sí me escuchas?')
    }
    else if(q.op!=='read')await send(q)
    return {...state,voiceStatus}
  })
  return {
    textOnly:()=>!!state.bot&&!state.joined&&!state.selected,
    connected:()=>Boolean(state.bot),
    begin:(force=false)=>audio.begin(force),
    warm:async()=>{
      if(state.bot)throw Error('Desconecta Discord antes de hablar en privado.')
      return (await send({op:'warm',qwen:mind.c.vozQwen&&!mind.c.vozWindows})).voiceStatus
    },
    hear:async(data:string)=>{
      if(state.bot)throw Error('Desconecta Discord para usar el micrófono privado.')
      const result=await send({op:'hear',audio:data})
      return result.transcript||''
    },
    active:audio.active,
    cancel:audio.cancel,
    say(text:string){
      if(!state.bot && mind.c.leerVoz)void audio.begin()(text)
    },
  }
}
