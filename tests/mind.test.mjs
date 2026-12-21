import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { Mind, silent } from '../aylin/mind.mjs'
import { studio } from '../aylin/server.mjs'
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
  let seen
  const stub = createServer(async (req, res) => {
    let raw = ''
    for await (const chunk of req) raw += chunk
    const obj = JSON.parse(raw)
    if (req.url === '/api/chat')
      return res.end(
        JSON.stringify({ message: { content: '{"temas":["luna"]}' } }),
      )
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
  assert.equal((await fetch(url + '/state')).status, 401)
  assert.equal(
    (
      await fetch(url + '/state', {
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
})
