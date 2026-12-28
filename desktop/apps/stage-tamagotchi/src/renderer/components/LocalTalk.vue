<script setup lang="ts">
import { ref, onBeforeUnmount, onMounted, onDeactivated } from 'vue'
import { useElectronEventaInvoke } from '@proj-airi/electron-vueuse'
import { social } from '../../shared/aylin'
import { gate, interruption } from '../mic-gate'

defineProps<{compact?:boolean,dock?:boolean}>()
const action=useElectronEventaInvoke(social)
const live=ref(false), busy=ref(false), status=ref('Listo para conversar'), level=ref(0)
const heard=ref(''),answer=ref(''),device=ref(localStorage.getItem('aylin-input')||'')
const devices=ref<MediaDeviceInfo[]>([])
const threshold=ref(Number(localStorage.getItem('aylin-threshold'))||0.014)
const interruptible=ref(localStorage.getItem('aylin-interrupt')!=='off')
const history:{role:string,content:string}[]=[]
const sessions=new BroadcastChannel('aylin-private-microphone')
sessions.onmessage=()=>{if(live.value)stop()}
const base='http://127.0.0.1:8765/v1/'
let ctx:AudioContext|undefined, mic:MediaStream|undefined, processor:ScriptProcessorNode|undefined
let id=0, controller:AbortController|undefined
async function list(){
  devices.value=(await navigator.mediaDevices.enumerateDevices()).filter(x=>x.kind==='audioinput')
}
function stop(){
  const wasLive=live.value
  id++
  live.value=busy.value=false
  controller?.abort()
  if(processor){processor.onaudioprocess=null;processor.disconnect()}
  mic?.getTracks().forEach(t=>t.stop())
  void ctx?.close().catch(()=>{})
  ctx=undefined;mic=undefined;processor=undefined
  level.value=0
  history.length=0
  status.value='Micrófono apagado'
  if(wasLive)void action({op:'interrupt'}).catch(()=>{})
}
async function turn(audio:Int16Array,n:number){
  busy.value=true
  status.value='Transcribiendo…'
  try{
    const signal=AbortSignal.any([controller!.signal,AbortSignal.timeout(180000)])
    const r=await fetch(base+'hear',{method:'POST',body:new Uint8Array(audio),signal})
    const result=await r.json()
    if(n!==id)return
    if(!r.ok)throw Error(result.error)
    if(!result.text?.trim()){status.value='No distinguí palabras. Sigo escuchando.';return}
    heard.value=result.text
    answer.value=''
    status.value='Pensando…'
    const input={role:'user',content:heard.value}
    const response=await fetch(base+'chat/completions',{method:'POST',signal,
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({model:'auto',stream:true,aylinVoice:true,messages:[...history,input]})})
    if(!response.ok)throw Error((await response.json()).error)
    const reader=response.body!.getReader()
    const decoder=new TextDecoder()
    let pending=''
    while(true){
      const {done,value}=await reader.read()
      if(n!==id)return
      if(done)break
      const lines=(pending+decoder.decode(value,{stream:true})).split('\n')
      pending=lines.pop()||''
      for(const line of lines){
        if(!line.startsWith('data:')||line.includes('[DONE]'))continue
        const piece=JSON.parse(line.slice(5)).choices?.[0]?.delta?.content
        if(piece){answer.value+=piece;status.value='Respondiendo…'}
      }
    }
    if(!answer.value.trim())throw Error('El modelo no devolvió texto. Comprueba el modelo activo.')
    status.value='Terminando…'
    history.push(input,{role:'assistant',content:answer.value})
    if(history.length>8)history.splice(0,2)
    await new Promise(resolve=>setTimeout(resolve,240))
    if(n===id){
      const voice=await action({op:'state'})
      if(n===id)status.value='Escuchando… '+(voice.voiceStatus||'')
    }
  }catch(e){
    if(n===id){stop();status.value=String(e)}
  }finally{if(n===id)busy.value=false}
}
async function start(){
  if(live.value)return
  sessions.postMessage('stop')
  device.value=localStorage.getItem('aylin-input')||''
  threshold.value=Number(localStorage.getItem('aylin-threshold'))||0.014
  interruptible.value=localStorage.getItem('aylin-interrupt')!=='off'
  let n=++id
  controller=new AbortController()
  live.value=true
  status.value='Abriendo micrófono…'
  heard.value=answer.value=''
  try{
    const stream=await navigator.mediaDevices.getUserMedia({audio:{deviceId:device.value?{exact:device.value}:undefined,echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false})
    if(n!==id){stream.getTracks().forEach(t=>t.stop());return}
    mic=stream
    mic.getAudioTracks()[0].onended=()=>{if(n===id)stop()}
    void list().catch(()=>{})
    ctx=new AudioContext({sampleRate:16000})
    await ctx.resume()
    if(n!==id)return
    const source=ctx.createMediaStreamSource(stream)
    processor=ctx.createScriptProcessor(1024,1,1)
    let process=gate()
    const interrupt=interruption()
    processor.onaudioprocess=e=>{
      if(n!==id)return
      const input=e.inputBuffer.getChannelData(0)
      if(busy.value){
        if(!interruptible.value)return
        const onset=interrupt(input,threshold.value)
        if(!onset)return
        if(status.value==='Respondiendo…'&&answer.value.trim()){
          history.push({role:'user',content:heard.value},{role:'assistant',content:answer.value.slice(0,250)+'… [interrumpida]'})
          if(history.length>8)history.splice(0,2)
        }
        n=++id
        controller?.abort()
        controller=new AbortController()
        busy.value=false
        void action({op:'interrupt'}).catch(()=>{})
        status.value='Te escucho…'
        process=gate()
        for(const frame of onset)process(frame,threshold.value)
        return
      }
      interrupt.reset()
      const block=process(input,threshold.value)
      level.value=block.level
      if(block.audio)void turn(block.audio,n)
    }
    source.connect(processor)
    processor.connect(ctx.destination)
    status.value='Escuchando…'
  }catch(e){
    if(n===id){stop();status.value='Revisa el dispositivo y el permiso de micrófono de Windows. '+String(e)}
  }
}
function hide(){if(document.hidden)stop()}
onMounted(()=>{void list().catch(()=>{});document.addEventListener('visibilitychange',hide)})
onDeactivated(stop)
onBeforeUnmount(()=>{sessions.close();document.removeEventListener('visibilitychange',hide);stop()})
function remember(){localStorage.setItem('aylin-interrupt',interruptible.value?'on':'off');localStorage.setItem('aylin-input',device.value);localStorage.setItem('aylin-threshold',String(threshold.value))}
defineExpose({start,stop,live,busy,level,status})
</script>
<template>
  <div v-if="!dock" :class="compact?'relative':'flex flex-col gap-3'">
    <template v-if="!compact">
      <p>Whisper local en español · Habla y haz una pausa de medio segundo. Con interrupciones activas, habla de forma sostenida para cortar mi respuesta.</p>
      <select v-model="device" :disabled="live" class="rounded-lg bg-neutral-500/10 p-2" @change="remember">
        <option value="">Micrófono predeterminado</option>
        <option v-for="(d,i) in devices.filter(x=>x.deviceId)" :key="d.deviceId" :value="d.deviceId">{{ d.label || 'Entrada '+(i+1) }}</option>
      </select>
      <label><input v-model="interruptible" type="checkbox" @change="remember"> Interrumpir hablando (mejor con auriculares)</label>
      <label>Umbral de voz · baja si no te detecta
        <input v-model.number="threshold" type="range" min="0.003" max="0.09" step="0.001" @change="remember">
      </label>
    </template>
    <button type="button" class="rounded-xl px-3 py-2 font-semibold" :class="live?'bg-red-500/25':'bg-teal-500/20'" @click="live?stop():start()">
      {{ live ? 'Detener' : compact?'Hablar':'Iniciar conversación' }}
    </button>
    <div v-if="!compact||live||status.startsWith('Error')||status.startsWith('Revisa')" :class="compact?'absolute bottom-full right-0 z-50 w-64 overflow-auto max-h-48 bg-white dark:bg-neutral-900 rounded-xl p-3 shadow-lg':''">
      <p role="status">{{ status }}</p>
      <meter v-if="live" min="0" max="0.1" :value="busy?0:level" />
      <p v-if="heard">Tú · {{ heard }}</p>
      <p v-if="answer">Aylin · {{ answer }}</p>
    </div>
  </div>
</template>
