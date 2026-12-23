import type { Mind } from './mind.mjs'
import type { SocialState } from '../../shared/aylin'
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
  app.once('before-quit', () => child?.stdin.end())
  defineInvokeHandler(createContext(ipcMain).context, social, async (q): Promise<SocialState> => {
    if (q.op === 'setup' || q.op === 'invite') {
      if (q.op === 'invite' && !/^\d+$/.test(state.bot)) throw new Error('Conecta tu bot primero.')
      await shell.openExternal(q.op === 'setup' ? 'https://discord.com/developers/applications' : 'https://discord.com/oauth2/authorize?client_id=' + state.bot + '&scope=bot&permissions=3148800')
      return state
    }
    if (q.op === 'read' && !mind.c.leerVoz) return state
    if (!child && ['state', 'off', 'leave', 'interrupt'].includes(q.op)) return state
    const proc = child ?? start()
    const c = mind.c
    const settings = { bromas:c.bromasDiscord, libre:c.iniciativaDiscord, timidez:c.carácter.timidez, picardía:c.carácter.picardía, rebeldía:c.carácter.rebeldía, independencia:c.carácter.independencia, modelo: c.modelo, rasgos: { humor: c.rasgos.humor }, franqueza: c.franqueza, ocurrencias: c.ocurrencias, velocidad: c.velocidad, locutor: c.locutor, natural: c.vozNatural }
    const key = ++id
    const speaking = q.op === 'read' || q.op === 'test'
    const payload = { id: key, settings, op: speaking ? 'say' : q.op, token: q.op === 'login' ? q.token : undefined, channel: q.channel, mode: q.mode, text: q.op === 'test' ? '¡Hola! Soy Aylin. A ver, ¿qué te parece cómo sueno ahora?' : q.text?.slice(0, 1200) }
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => pending.get(key)?.(), 85000)
      pending.set(key, (msg) => {
        clearTimeout(timer)
        pending.delete(key)
        if (!msg || msg.error) return reject(new Error(msg?.error || 'No se pudo iniciar el módulo de voz y Discord. Revisa la instalación.'))
        if (!speaking && msg.result) state = msg.result
        resolve(state)
      })
      proc.stdin.write(JSON.stringify(payload) + '\n')
    })
  })
  return {
    connected: () => Boolean(state.bot),
    say(text: string) {
      if (state.bot || !mind.c.leerVoz) return
      const c = mind.c
      const proc = child ?? start()
      proc.stdin.write(JSON.stringify({ op: 'say', id: ++id, text, settings: { velocidad: c.velocidad, locutor: c.locutor, natural: c.vozNatural } }) + '\n')
    },
  }
}
