import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {gate,interruption} from '../desktop/apps/stage-tamagotchi/src/renderer/mic-gate.ts'
import {openSky,uniqueButton,validateRelease} from '../desktop/apps/stage-tamagotchi/src/main/aylin/opensky.ts'
import bundled from '../desktop/apps/stage-tamagotchi/src/main/aylin/opensky.json' with { type:'json' }
import {chatStyle} from '../desktop/apps/stage-tamagotchi/src/main/aylin/chat-style.mjs'
import {desktopIntent} from '../desktop/apps/stage-tamagotchi/src/main/aylin/desktop-intent.mjs'
import {needsApproval} from '../desktop/apps/stage-tamagotchi/src/main/aylin/opensky-desktop.mjs'

test('only sustained speech interrupts, onset buffers survive reuse',()=>{
  const frame=new Float32Array(1024).fill(0.08)
  const check=interruption()
  assert.equal(check(frame,.02),undefined)
  check(new Float32Array(1024),.02)
  for(let i=0;i<3;i++)assert.equal(check(frame,.02),undefined)
  const onset=check(frame,.02)
  frame.fill(0)
  const process=gate()
  for(const f of onset)process(f,.02)
  let out
  for(let i=0;i<8;i++)out=process(frame,.02)
  assert.equal(out.audio.filter(n=>n>0).length,4096)
})
test('chat and spoken prompts react to corrections and keep technical instructions',()=>{
  assert.match(chatStyle('no, espera').guide,/interrumpió/)
  assert.match(chatStyle('al final ya salió',[{role:'assistant',content:'¿Arrancó?'}]).guide,/detalle concreto/)
  assert.equal(chatStyle('explica el error').task,true)
  assert.equal(chatStyle('me siento solo').sensitive,true)
})
const button={id:'ok',role:'button',name:'Guardar',x:50,y:30,width:20,height:10}
test('reject ambiguous, partial or non-button controls and malformed updates',()=>{
  for(const controls of [[button,button],[{...button,role:'link'}],[]])assert.throws(()=>uniqueButton({controls},'Guardar'))
  assert.throws(()=>uniqueButton({controls:[button],truncated:true},'Guardar'))
  assert.throws(()=>validateRelease({...bundled,commit:'../main'}))
  assert.throws(()=>validateRelease({...bundled,revision:2,source:'invalid'}))
  assert.equal(validateRelease({...bundled,source:'a'.repeat(64)}).source,bundled.source)
})
test('OpenSky protocol checks destination again after consent', {skip:process.platform==='win32'}, async t=>{
  const root=await mkdtemp(join(tmpdir(),'sky-'))
  t.after(()=>rm(root,{recursive:true,force:true}))
  const folder='driver-sim'
  await mkdir(join(root,folder))
  const exe=join(root,folder,'controls.exe')
  async function install(changed){
    const code=`#!/usr/bin/env node
const rl=require('node:readline').createInterface({input:process.stdin})
rl.on('line',line=>{
  if(line==='invoke'){console.log('"pressing"');console.log('true');return}
  const q=JSON.parse(line)
  if(q.press&&(q.window!=='original'||q.x!==60||q.y!==35))process.exit(1)
  console.log('"ready"')
  console.log(JSON.stringify({window:q.press&&${changed}?'other':'original',controls:[${JSON.stringify(button)}]}))
})`
    await writeFile(exe,code,{mode:0o700})
    await writeFile(join(root,'current.json'),JSON.stringify({folder,release:bundled,hash:createHash('sha256').update(code).digest('hex')}))
  }
  const signal=AbortSignal.timeout(30000)
  await install(false)
  const sky=openSky(root,async()=>true)
  assert.match(await sky.run('',signal),/Guardar/)
  assert.match(await openSky(root,async()=>false).run('Guardar',signal),/Cancelado/)
  assert.match(await sky.run('guardar',signal),/pulsado/)
  assert.match(await sky.run('/pc conserva los cambios',signal,async prompt=>{
    assert.match(prompt,/Guardar/)
    return {index:0}
  }),/pulsado/)
  assert.match(await sky.run('/pc otro objetivo',signal,async()=>({index:90})),/inequívoco/)
  assert.match(await sky.run('Guardar → Guardar',signal),/Botones pulsados/)
  assert.match(await sky.run('Guardar → Guardar → Guardar → Guardar → Guardar',signal),/cuatro/)
  button.name='Nueva pestaña'
  await install(false)
  assert.match(await sky.run('/tabs 1 navegador',signal),/OpenSky pulsó/)
  button.name='Guardar'
  await install(true)
  await assert.rejects(sky.run('Guardar',signal),/cancelada/)
  await writeFile(exe,'corrupt')
  await assert.rejects(sky.run('Guardar',signal),/Instala/)
})

test('OpenSky recognizes natural desktop requests without a fixed command prefix',()=>{
  assert.deepEqual(desktopIntent('abre el navegador',true),{op:'control',goal:'/tabs 1 navegador'})
  assert.deepEqual(desktopIntent('puedes mirar qué está pasando aquí?',true),{op:'look',goal:'puedes mirar qué está pasando aquí?'})
  assert.deepEqual(desktopIntent('creo que deberíamos organizar estos archivos',true),{op:'control',goal:'/pc creo que deberíamos organizar estos archivos'})
  assert.deepEqual(desktopIntent('abre Chrome y busca documentación de Node',true),{op:'control',goal:'/pc abre Chrome y busca documentación de Node'})
  assert.equal(desktopIntent('abre el navegador',false).op,'control')
  assert.equal(desktopIntent('me gusta este tema',true),undefined)
})

test('OpenSky recognizes conversational requests and leaves ordinary chat alone',()=>{
  assert.deepEqual(desktopIntent('mira este error',true),{op:'look',goal:'mira este error'})
  assert.deepEqual(desktopIntent('puedes revisar esto?',true),{op:'look',goal:'puedes revisar esto?'})
  assert.deepEqual(desktopIntent('comprueba si tengo abierto Discord',true),{op:'look',goal:'comprueba si tengo abierto Discord'})
  assert.deepEqual(desktopIntent('quiero que abras el navegador',true),{op:'control',goal:'/pc quiero que abras el navegador'})
  assert.deepEqual(desktopIntent('puedes mover estos archivos',true),{op:'control',goal:'/pc puedes mover estos archivos'})
  assert.equal(desktopIntent('me gusta este tema',true),undefined)
})

test('routine read-only desktop requests need no extra approval, risky actions do',()=>{
  assert.equal(needsApproval('abre el navegador'),false)
  assert.equal(needsApproval('revisa esta ventana'),false)
  assert.equal(needsApproval('mira qué está pasando aquí'),false)
  assert.equal(needsApproval('borra estos archivos'),true)
  assert.equal(needsApproval('escribe y envía este mensaje'),true)
  assert.equal(needsApproval('instala este programa'),true)
  assert.equal(needsApproval('abre Chrome y busca documentación'),true)
  assert.equal(needsApproval('organiza estos archivos'),true)
})
