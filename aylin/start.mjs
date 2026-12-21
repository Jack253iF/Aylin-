import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
if (!existsSync('airi/node_modules')) {
  console.error('Primera ejecución: sigue la instalación del README de Aylin.')
  process.exit(1)
}
await import('./server.mjs')
const child = spawn('pnpm dev:tamagotchi', {
  cwd: 'airi',
  shell: true,
  stdio: 'inherit',
})
child.on('exit', (code) => process.exit(code ?? 1))
