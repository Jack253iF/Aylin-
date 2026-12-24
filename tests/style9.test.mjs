import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {bank,indexExamples} from '../desktop/apps/stage-tamagotchi/src/main/aylin/style-bank.mjs'
import {makeRequest} from '../desktop/apps/stage-tamagotchi/src/main/aylin/conversation.mjs'
import {playback} from '../desktop/apps/stage-tamagotchi/src/main/aylin/playback.mjs'
const file=new URL('../Dialogos-Aylin.txt',import.meta.url)
test('editable corpus and exact match',()=>{
  const lines=readFileSync(file,'utf8').trim().split('\n').filter(s=>!s.startsWith('#'))
  assert.ok(new Set(lines.map(x=>x.split('|')[1])).size>=2000)
  assert.ok(lines.every(x=>x.length<=220&&x.split('|').length===3))
  const search=bank(file)
  assert.match(search('NO FUNCIONA LA VOZ'),/Piper/)
  assert.match(search('me encanta la fotografia'),/sombras/)
  assert.equal(search('xyzabc'),'')
  assert.equal(bank('missing-file')('hola'),'')
})
test('skip invalid records and opposite polarity',()=>{
  const select=indexExamples('x|no funciona ollama|prueba\nx|hola|yo|extra')
  assert.equal(select('funciona ollama'),'')
  assert.equal(select('hola'),'')
})
test('brief limit excludes questions and images',()=>{
  const request=content=>makeRequest({messages:[{role:'user',content}]},'qwen3-vl:8b','persona')
  assert.equal(request('hola!').max_tokens,256)
  assert.equal(request('hola, explica esto').max_tokens,undefined)
  const parts=[{type:'image_url',image_url:{url:'data:image/png;base64,AA=='}}]
  assert.deepEqual(request(parts).messages.at(-1).content,parts)
})
test('Qwen fails once and falls back for remaining phrases',async()=>{
  const calls=[]
  const say=playback(()=>({vozQwen:true,leerVoz:true}),async(t,n,q)=>{calls.push(q);if(q)throw Error('CUDA')},()=>{},()=>{},()=>{}).begin()
  await say('Hola')
  await say('Otra frase')
  assert.deepEqual(calls,[true,false,false])
})
