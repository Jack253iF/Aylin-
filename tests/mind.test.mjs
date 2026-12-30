import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { Mind, silent, defaults } from '../desktop/apps/stage-tamagotchi/src/main/aylin/mind.mjs'
import { recall, readTone } from '../desktop/apps/stage-tamagotchi/src/main/aylin/episodes.mjs'
import { studio, isLocalModel, lightweight } from '../desktop/apps/stage-tamagotchi/src/main/aylin/proxy.mjs'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
const hour = 3600000
test('settings validate atomically', () => {
  const m = new Mind()
  assert.throws(() => m.settings({ nombre: 'X', rasgos: { humor: 105 } }))
  assert.equal(m.c.nombre, 'Aylin')
  assert.throws(() => m.settings({ rasgos: { inventado: 40 } }))
})
test('different affect clocks and slower personality', () => {
  const m = new Mind()
  m.add(
    'x',
    { ánimo: { alegría: 1, confianza: 1 }, rasgos: { humor: 1 } },
    'charla',
    1,
  )
  const { mood, current } = m.state(10 * hour)
  assert.equal(mood.alegría, 60)
  assert.ok(mood.confianza > 50 && current.humor > 65)
})
test('bounded drift and retention under repetition', () => {
  const m = new Mind()
  m.settings({ retención: 50, evolución: 100 })
  for (let i = 0; i < 100; i++) m.add('a', { rasgos: { humor: 99 } })
  assert.equal(m.state().current.humor, 85)
  assert.equal(m.state().events.length, 50)
})
test('forgetting removes derived signals after restart', () => {
  const dir = mkdtempSync(join(tmpdir(), 'aylin-')),
    file = join(dir, 'test.db')
  let m = new Mind(file)
  m.add('astronomía', { temas: ['sol'], ánimo: { calma: -1 } })
  m.db.close()
  m = new Mind(file)
  assert.match(m.prompt('astronomía'), /astronomía/)
  m.forget(1)
  assert.equal(m.state().mood.calma, 65)
  assert.deepEqual(m.state().interests, [])
  m.db.close()
  rmSync(dir, { recursive: true })
})
test('habits require distinct days and expire', () => {
  const m = new Mind(),
    now = new Date(2026, 5, 1, 12).getTime()
  for (const d of [0, 0, 1]) m.add('x', {}, 'charla', now - d * 24 * hour)
  assert.equal(m.state(now).habits.length, 0)
  m.add('x', {}, 'charla', now - 48 * hour)
  assert.equal(m.state(now).habits[0].days, 3)
  assert.equal(m.state(now + 30 * 24 * hour).habits.length, 0)
})
test('privacy controls', () => {
  const m = new Mind()
  m.add('sensor', {}, 'entorno')
  m.settings({ memoria: false })
  m.add('dato')
  assert.equal(m.state().events.length, 0)
})
test('quiet hours wrap midnight', () => {
  const c = new Mind().c
  for (const h of [0, 7, 23]) assert.ok(silent(c, new Date(2026, 1, 1, h)))
  assert.ok(!silent(c, new Date(2026, 1, 1, 8)))
})
test('provider, access, streaming and learning', async (t) => {
  const m = new Mind()
  let seen, deepCalls = 0
  const stub = createServer(async (req, res) => {
    if (req.url === '/api/tags') return res.end(JSON.stringify({ models: [{ name: 'local:latest', size: 100 }, { name: 'qwen:cloud', size: 0 }, { name: 'remote:latest', size: 100, remote_host: 'ollama.com' }] }))
    let raw = ''
    for await (const chunk of req) raw += chunk
    const obj = JSON.parse(raw)
    if (req.url === '/api/chat') {
      deepCalls++
      return res.end(
        JSON.stringify({ message: { content: '{"temas":["luna"]}' } }),
      )
    }
    seen = obj
    res.end(
      obj.stream
        ? 'data: [DONE]\n\n'
        : '{"choices":[{"message":{"content":"Hola"}}]}',
    )
  }).listen(0, '127.0.0.1')
  await once(stub, 'listening')
  const app = studio(
    m,
    'test',
    'http://127.0.0.1:' + stub.address().port,
  ).listen(0, '127.0.0.1')
  await once(app, 'listening')
  t.after(() => {
    app.close()
    stub.close()
  })
  const url = 'http://127.0.0.1:' + app.address().port
  const headers = { Authorization: 'Bearer test' }
  assert.equal((await fetch(url + '/v1/models')).status, 401)
  assert.equal(
    (
      await fetch(url + '/v1/models', {
        headers: { ...headers, Origin: 'https://example.com' },
      })
    ).status,
    403,
  )
  for (const stream of [true, false]) {
    const r = await fetch(url + '/v1/chat/completions', {
      headers,
      method: 'POST',
      body: JSON.stringify({
        model: 'local:latest',
        messages: [{ role: 'user', content: 'luna' }],
        stream,
      }),
    })
    assert.match(await r.text(), stream ? /DONE/ : /Hola/)
    assert.match(seen.messages[0].content, /Aylin/)
  }
  for (let i = 0; i < 50 && m.state().events.length < 2; i++)
    await new Promise((resolve) => setTimeout(resolve, 10))
  assert.deepEqual(m.state().interests, ['luna'])
  assert.equal(deepCalls, 0)
  assert.equal(seen.model, 'local:latest')
  const listed = await (await fetch(url + '/v1/models', { headers })).json()
  assert.deepEqual(listed.data.map(x => x.id), ['local:latest'])
  const cloud = await fetch(url + '/v1/chat/completions', { method: 'POST', headers, body: JSON.stringify({ model: 'qwen:cloud', messages: [{ role: 'user', content: 'test' }] }) })
  assert.equal(cloud.status, 400)
  m.settings({ análisisDetallado: true })
  await (await fetch(url + '/v1/chat/completions', { method: 'POST', headers, body: JSON.stringify({ model: 'local:latest', messages: [{ role: 'user', content: 'luna' }] }) })).text()
  for (let i = 0; i < 50 && m.state().events.length < 3; i++) await new Promise(resolve => setTimeout(resolve, 10))
  assert.equal(deepCalls, 1)
})

test('local-only catalogue and lightweight sentiment', () => {
  assert.equal(isLocalModel({ name: 'qwen:cloud', size: 100 }), false)
  assert.equal(isLocalModel({ name: 'qwen:local', size: 100 }), true)
  assert.equal(isLocalModel({ name: 'remote', size: 100, remote_model: 'model' }), false)
  assert.equal(isLocalModel({ name: 'missing', size: 0 }), false)
  assert.ok(lightweight('gracias por hablar de astronomía').ánimo.alegría > 0)
})

test('Aylin personality defaults stay gentle and memory favors contextual matches',()=>{
  assert.equal(defaults.edad,15)
  assert.ok(defaults.carácter.orgullo<30)
  assert.ok(defaults.carácter.timidez>30)
  const now=Date.now()
  const events=[
    {id:1,t:now-1000,kind:'charla',text:'Me interesa la fotografía nocturna en la ciudad',topics:['fotografía','noche'],tone:'neutral',mood:{}},
    {id:2,t:now-2000,kind:'charla',text:'La fotografía es interesante',topics:['fotografía'],tone:'neutral',mood:{}},
    {id:3,t:now-3000,kind:'charla',text:'La biología marina estudia el océano',topics:['biología'],tone:'neutral',mood:{}},
  ]
  const results=recall(events,'fotografía nocturna',now)
  assert.equal(results[0][0],1)
  assert.equal(recall(events,'arquitectura medieval',now).length,0)
})

test('existing default character age migrates without resetting other preferences',()=>{
  const dir=mkdtempSync(join(tmpdir(),'aylin-age-'))
  const file=join(dir,'memory.sqlite')
  let m=new Mind(file)
  m.settings({edad:24,brevedad:83})
  m.db.exec('DELETE FROM module_version WHERE version=12')
  m.db.close()
  m=new Mind(file)
  assert.equal(m.c.edad,15)
  assert.equal(m.c.brevedad,83)
  m.db.close()
  rmSync(dir,{recursive:true,force:true})
})

test('emotional interpretation recognizes frustration, curiosity and celebration',()=>{
  assert.equal(readTone('Estoy frustrado por este error'),'frustracion')
  assert.equal(readTone('Tengo curiosidad por el resultado'),'curiosidad')
  assert.equal(readTone('Estoy feliz por el resultado'),'celebracion')
  const m=new Mind()
  m.add('Estoy frustrado por este error')
  assert.ok(m.state().mood.frustración>10)
  m.add('Tengo curiosidad por el resultado')
  assert.ok(m.state().mood.curiosidad>70)
  m.add('Estoy feliz por el resultado')
  assert.ok(m.state().mood.alegría>60)
})
