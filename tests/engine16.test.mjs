import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {mkdtemp,mkdir,writeFile,rm,readdir} from 'node:fs/promises'
import {adapt,desktopEngine} from '../desktop/apps/stage-tamagotchi/src/main/aylin/opensky-desktop.mjs'
import {desktopIntent} from '../desktop/apps/stage-tamagotchi/src/main/aylin/desktop-intent.mjs'
test('routing keeps unrelated chat out of desktop, incompatible engine cannot install',()=>{
  assert.throws(()=>adapt('new release'),/Cambió/)
  for(const s of ['Abre el Bloc de notas y escribe hola','OpenSky, cambia a Firefox','usa mi PC para cambiar de ventana'])assert.ok(desktopIntent(s,true).goal.startsWith('/pc '))
  assert.equal(desktopIntent('no abras el Bloc de notas',true),undefined)
  assert.equal(desktopIntent('cuéntame cómo cambiar de ventana',true),undefined)
})
test('desktop process receives only local model, handles abort and clears request', {skip:process.platform==='win32'},async t=>{
  const root=await mkdtemp(join(tmpdir(),'aylin-'))
  t.after(()=>rm(root,{recursive:true,force:true}))
  const folder='engine-demo',dir=join(root,folder)
  const bin=join(dir,'node_modules/electron/dist')
  await mkdir(bin,{recursive:true})
  await mkdir(join(dir,'app'))
  await writeFile(join(dir,'app/main.js'),'test')
  await writeFile(join(root,'engine.json'),JSON.stringify({folder,hash:createHash('sha256').update('test').digest('hex')}))
  await writeFile(join(bin,'electron.exe'),`#!/usr/bin/env node
const fs=require('fs'),job=process.env.AYLIN_JOB
const q=JSON.parse(fs.readFileSync(job))
if(q.input!=='hold')fs.writeFileSync(job+'.result',JSON.stringify({kind:'reply',text:q.model+' '+q.input}))
setInterval(()=>{},1000)`,{mode:0o700})
  const engine=desktopEngine(root,async()=>Response.json({models:[{name:'abc:latest',size:4},{name:'bad-cloud',size:4}]}),async()=>true)
  await assert.rejects(engine.run('x','bad-cloud',AbortSignal.timeout(5000)),/local/)
  assert.match(await engine.run('escribe hola','abc',AbortSignal.timeout(5000)),/abc:latest escribe hola/)
  await assert.rejects(engine.run('hold','abc',AbortSignal.timeout(500)))
  assert.equal((await readdir(root)).filter(x=>x.startsWith('task-')).length,0)
})
