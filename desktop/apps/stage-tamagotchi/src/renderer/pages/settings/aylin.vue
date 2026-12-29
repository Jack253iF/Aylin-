<script setup lang="ts">
import { useConsciousnessStore } from '@proj-airi/stage-ui/stores/modules/consciousness'
import { useProviderConfigStore } from '@proj-airi/stage-ui/stores/providers/config'
import { useProviderStore } from '@proj-airi/stage-ui/stores/providers/provider'
import AgencyPanel from '../../components/AgencyPanel.vue'
import AgencyControls from '../../components/AgencyControls.vue'
import LocalTalk from '../../components/LocalTalk.vue'
import { useRouter, useRoute } from 'vue-router'
import { skyDriver, presence, social } from '../../../shared/aylin'
import type { AylinState, SocialState } from '../../../shared/aylin'
import { useElectronEventaInvoke } from '@proj-airi/electron-vueuse'
import { Button } from '@proj-airi/ui'
import { computed, onMounted, ref, watch } from 'vue'
import { aylinForget, aylinRemember, aylinSettings, aylinState } from '../../../shared/aylin'

const router = useRouter()
const route=useRoute()
const panel=computed(()=>String(route.query.panel||'mente'))
const preparing=ref(false)
async function prepare(){
  preparing.value=true
  try{
    const res=await fetch('http://127.0.0.1:8765/v1/prepare',{method:'POST'})
    const body=await res.json()
    if(!res.ok)throw Error(body.error)
    alert.value=body.model+' · '+(body.voice||'Modelo preparado')
    await diagnose()
  }catch(e){alert.value=String(e)}
  finally{preparing.value=false}
}
const runtime=ref('')
const vision=ref('')
async function diagnose(){
  const selected=model.value
  if(!selected)return
  runtime.value='Consultando Ollama…'
  try{
    const res=await fetch('http://127.0.0.1:8765/v1/runtime?model='+encodeURIComponent(selected),{cache:'no-store'})
    const data=await res.json()
    if(selected!==model.value)return
    if(!res.ok)throw Error(data.error)
    vision.value=Array.isArray(data.capabilities)?data.capabilities.includes('vision')?'Admite imágenes':'Solo texto para este módulo':'Capacidad visual sin confirmar'
    const gb=(n:number)=>(n/1073741824).toFixed(2)
    runtime.value=!data.known?'No se pudo consultar la memoria':!data.active?'Sin cargar. Envía un mensaje y actualiza.':typeof data.vram!=='number'?'VRAM sin datos':
      (data.vram===0?'CPU':data.vram<data.bytes?'GPU + CPU':'GPU')+' · '+gb(data.vram)+' GiB en VRAM de '+gb(data.bytes)+' GiB'+(data.context?' · Contexto '+data.context:'')
  }catch(e){runtime.value=String(e)}
}
const observe = useElectronEventaInvoke(presence)
const workshopBusy = ref(false)
const eraseWorkshop = ref(false)
const workshopResult = ref('')
async function workshop(clear=false) {
  if(workshopBusy.value)return
  workshopBusy.value=true
  try {
    workshopResult.value=await observe({op:clear?'clearWorkshop':'create'})
    const next=await read()
    if(state.value)state.value.pieces=next.pieces
  }
  catch(e){workshopResult.value=String(e)}
  finally{workshopBusy.value=false;eraseWorkshop.value=false}
}
const visualQuestion = ref('')
const goal = ref('')
const result = ref('')
async function testTab(){
  result.value='Cambia al navegador en cuatro segundos o espera la confirmación.'
  try{result.value=await observe({op:'control',goal:'/tabs 1 navegador'})}catch(e){result.value=String(e)}
}
async function sense(op: 'look' | 'reflect' | 'point' | 'control' | 'inspect' | 'pause' | 'status') {
  result.value = op === 'look' || op === 'point' || op === 'control' || op === 'inspect' ? 'Cambia a la ventana que quieres mostrar en 4 segundos.' : 'Un momento…'
  try { result.value = await observe({ op, goal: op === 'look' ? visualQuestion.value : op === "inspect"  ? "" : goal.value }) }
  catch (e) { result.value = String(e) }
}
const read = useElectronEventaInvoke(aylinState)
const write = useElectronEventaInvoke(aylinSettings)
const forget = useElectronEventaInvoke(aylinForget)
const remember = useElectronEventaInvoke(aylinRemember)
const note = ref('')
const kind = ref<'recuerdo' | 'entorno'>('recuerdo')
const state = ref<AylinState>()
const status = ref('')
const saving = ref(false)
const clearConfirm = ref(false)
const switches = [
  ['memoria', 'Memoria persistente'],
  ['hábitos', 'Aprender hábitos de conversación'],
  ['diario', 'Diario autobiográfico simulado'],



  ['análisisDetallado', 'Análisis profundo (más uso de GPU/RAM)'],
] as const
const sliders = [
  ['franqueza', 'Franqueza y criterio propio'],
  ['ocurrencias', 'Ocurrencias absurdas'],
  ['brevedad', 'Respuestas breves'],
  ['evolución', 'Evolución de personalidad'],
  ['reactividad', 'Reactividad emocional'],
  ['intensidad', 'Intensidad de curiosidad'],
  ['espontaneidad', 'Espontaneidad'],
] as const
async function refresh() {
  try { state.value = await read() }
  catch (e) { status.value = String(e) }
}
async function save() {
  if (!state.value) return
  saving.value = true
  try {
    result.value = ''

    const {modelo:_,...settings}=state.value.config
    state.value = await write(JSON.parse(JSON.stringify(settings)))
    status.value = 'Configuración guardada en tu PC.'
    return true
  }
  catch (e) { status.value = String(e) }
  finally { saving.value = false }
}
async function remove(id: number | 'all') {
  try { state.value = await forget(id); clearConfirm.value = false; status.value = 'Recuerdo eliminado.' }
  catch (e) { status.value = String(e) }
}
async function addNote() {
  try { state.value = await remember({ kind: kind.value, text: note.value }); note.value = ''; status.value = 'Recuerdo añadido.' }
  catch (e) { status.value = String(e) }
}
const invoke = useElectronEventaInvoke(social)
const brain = useConsciousnessStore()
const providers = useProviderStore()
const configs = useProviderConfigStore()
const botToken = ref('')
const channel = ref('')
const mode = ref<'ask' | 'auto' | 'manual'>('ask')
const discord = ref<SocialState>()
const models = ref<{name: string, size: number}[]>([])
const model = ref('')
const alert = ref('')
const waiting = ref(false)
async function scan() {
  try {
    const response = await fetch('http://127.0.0.1:8765/v1/models', { cache: 'no-store' })
    if (!response.ok) throw new Error()
    const data = await response.json()
    models.value = data.data.map((x: {id: string, size: number}) => ({ name: x.id, size: x.size }))
    const saved=state.value?.config.modelo
    model.value = models.value.find(x=>x.name===saved)?.name || models.value.find(x=>x.name===brain.activeModel)?.name || data.preferred || ''
    if (!models.value.some(m => m.name === model.value)) model.value = models.value[0]?.name || ''
    alert.value = models.value.length ? '' : 'Ollama no tiene modelos de chat locales disponibles.'
    if(model.value && (brain.activeProvider!=='ollama'||brain.activeModel!==model.value))await choose()
    await diagnose()
  }
  catch { alert.value = 'No pude leer Ollama. Abre Ollama y pulsa Detectar de nuevo.' }
}
async function choose() {
  if (!model.value) return
  try {
    await providers.initializeProvider('ollama')
    await configs.patchProviderConfig('ollama', { baseUrl: 'http://127.0.0.1:8765/v1/' })
    await providers.forceProviderConfigured('ollama')
    brain.activeProvider = 'ollama'
    brain.activeModel = model.value
    await configs.setProviderModel('ollama', model.value)
    await write({ modelo: model.value })
    if (state.value) state.value.config.modelo = model.value
    await diagnose()
    alert.value = 'Modelo seleccionado para el chat y Discord. Si Discord está activo, vuelve a conectar el canal.'
  }
  catch (e) { alert.value = String(e) }
}
async function action(op: Parameters<typeof invoke>[0] extends infer T ? T extends { op: infer O } ? O : never : never) {
  waiting.value = true
  try {
    discord.value = await invoke({ op, channel: channel.value, mode: mode.value, token: op === 'login' ? botToken.value.trim() : undefined })
    channel.value = discord.value.selected || channel.value || discord.value.channels[0]?.id || ''
    alert.value = op === 'test' ? discord.value.voiceStatus || '' : discord.value.status
  }
  catch (e) { alert.value = String(e) }
  finally { if (op === 'login') botToken.value = ''; waiting.value = false }
}
function preset(playful: boolean) {
  const c = state.value?.config
  if (!c) return
  Object.assign(c, playful ? { franqueza: 84, ocurrencias: 78, espontaneidad: 74, brevedad: 74, filosófica: true, autonomía: true } : { franqueza: 62, ocurrencias: 12, espontaneidad: 24, brevedad: 65, autonomía: false })
  Object.assign(c.carácter, playful ? { timidez: 12, orgullo: 68, rebeldía: 82, picardía: 90, imaginación: 85, sarcasmo: 68 } : { timidez: 65, orgullo: 32, rebeldía: 20, picardía: 32, imaginación: 64, sarcasmo: 15 })
  Object.assign(c.rasgos, playful ? { humor: 85, iniciativa: 74, escepticismo: 65 } : { humor: 38, iniciativa: 36, escepticismo: 55 })
}
const socialRoom=ref('')
async function selectRoom(id:string){
  try{discord.value=await invoke({op:'textChannel',channel:id});socialRoom.value=discord.value.textChannel||''}
  catch(e){alert.value=String(e)}
}
async function desktopTask(){
  result.value='Cambia a la aplicación de destino y revisa la autorización.'
  try{result.value=await observe({op:'control',goal:'/pc '+goal.value.trim()})}catch(e){result.value=String(e)}
}
const driver=useElectronEventaInvoke(skyDriver)
const skyStatus=ref(''), installing=ref(false)
async function setDriver(enabled:boolean){
  state.value=await write({openSky:enabled})
}
async function manageSky(op:'status'|'install'|'update'){
  if(installing.value)return
  installing.value=true
  try{
    const timer=op==='status'?undefined:setInterval(()=>{void driver('status').then(s=>{if(installing.value)skyStatus.value=s}).catch(()=>{})},2500)
    try{skyStatus.value=await driver(op)}finally{clearInterval(timer)}
    if(op!=='status'&&skyStatus.value.startsWith('Instalado'))await setDriver(true)
  }catch(e){skyStatus.value=String(e)}
  finally{installing.value=false}
}
async function loadPanel(){
  if(panel.value==='pc')await manageSky('status')
  if(['modelo','vision','oido'].includes(panel.value))await scan()
  if(['discord','voz'].includes(panel.value))await action('state')
}
watch(panel,loadPanel)
onMounted(async () => { await refresh(); await loadPanel() })
</script>

<template>
  <div class="flex flex-col gap-5 pb-12">
    <button class="self-start rounded-xl bg-neutral-500/10 px-3 py-2" @click="router.push('/settings/modules')">← Módulos</button>
    <p v-if="alert" role="status">{{ alert }}</p>
    <div v-if="state" class="flex flex-col gap-5">
      <template v-if="panel==='modelo'">
      <section class="flex flex-col gap-3 rounded-xl bg-neutral-500/5 p-4">
        <h3 class="font-semibold">Modelo instalado en esta PC</h3>
        <select v-model="model" @change="diagnose" class="rounded-lg bg-neutral-500/10 p-3">
          <option v-for="item in models" :key="item.name" :value="item.name">{{ item.name }} · {{ (item.size / 1e9).toFixed(1) }} GB en disco</option>
        </select>
        <div class="flex flex-wrap gap-2">
          <Button label="Detectar de nuevo" @click="scan" />
          <Button label="Usar este modelo" :disabled="!model" @click="choose" />
        </div>
        <p class="text-sm">Activo en el chat · {{ brain.activeModel || 'Sin elegir' }}</p>
        <p>{{ model }} · {{ vision }}</p>
        <p>{{ runtime }}</p>
        <Button :disabled="preparing || model!==brain.activeModel" :label="preparing?'Cargando…':'Preparar modelo y voz'" @click="prepare" />
        <Button label="Actualizar GPU y contexto" @click="diagnose" />
        <small>Memoria asignada según Ollama. Si indica CPU, comprueba el controlador NVIDIA y la VRAM libre. Prueba Piper para liberar la GPU de voz.</small>
      </section>
      </template>
      <template v-else-if="panel==='oido'">
        <h3>Oído · {{ model }}</h3>
        <Button :disabled="preparing" :label="preparing?'Cargando…':'Preparar modelo y voz'" @click="prepare" />
        <LocalTalk />
        <p>También puedes pulsar el micrófono del avatar. La sesión de voz usa su propio hilo breve y el diario compartido.</p>
      </template>
      <template v-else-if="panel==='voz'">
      <details open class="rounded-xl bg-neutral-500/5 p-4">
        <summary class="cursor-pointer font-semibold">Voz local · Qwen, Piper, Kokoro y Windows</summary>
        <p role="status" class="my-2">{{ discord?.voiceStatus || alert }}</p>
        <Button label="Ver estado de la lectura" @click="action('state')" />
        <Button label="Detener lectura" @click="action('interrupt')" />
        <label class="my-2 flex flex-col">Sensibilidad del detector anterior · {{ state.config.corteVoz || 'apagado' }}
          <input v-model.number="state.config.corteVoz" type="range" min="0" max="100">
        </label>
        <p>Para interrumpirme con el micrófono del avatar, ajusta la detección en Oído.</p>
        <div class="mt-3 flex flex-col gap-3">
          <label><input v-model="state.config.leerVoz" type="checkbox"> Leer respuestas en voz alta</label>
          <p class="text-sm">Desactiva la voz anterior para evitar que hablen dos voces. Guarda antes de probar.</p>
          <label><input v-model="state.config.vozWindows" type="checkbox"> Usar directamente la voz instalada de Windows</label>
          <p class="text-sm">Si falla Kokoro, se intenta Piper y después Windows. La voz de Windows usa el idioma español si está instalado y solo se aplica al escritorio.</p>
          <label v-if="!state.config.vozWindows"><input v-model="state.config.vozQwen" type="checkbox"> Qwen3-TTS · voz propia en escritorio (requiere -ConVozQwen y companion/mi-voz.wav)</label>
          <label v-if="!state.config.vozWindows"><input v-model="state.config.vozNatural"  type="checkbox"> Kokoro · Dora en español (CPU)</label>
          <select v-if="!state.config.vozNatural && !state.config.vozWindows" v-model.number="state.config.locutor"  class="rounded-lg bg-neutral-500/10 p-2">
            <option :value="0">Sharvard · Voz 1</option><option :value="1">Sharvard · Voz 2</option>
          </select>
          <label>Velocidad · {{ state.config.velocidad }} %
            <input v-model.number="state.config.velocidad" class="w-full" type="range" min="75" max="135">
          </label>
          <Button label="Guardar voz y escuchar" :disabled="waiting" @click="save().then(ok => ok && action('test'))" />
        </div>
      </details>
      </template>
      <template v-else-if="panel==='vision'">
        <h3>Visión · {{ model }} · {{ vision }}</h3>
        <p>Desde el chat o el micrófono puedes decir «Mira mi pantalla y explica el error». Tendrás cuatro segundos para mostrarla. Con el permiso continuo apagado se pregunta antes de cada consulta.</p>
        <p>El modelo activo interpreta la imagen. Este módulo controla las capturas, las preguntas y los permisos.</p>
        <label><input v-model="state.config.percepción" type="checkbox"> Permitir análisis del monitor principal con Ollama local</label>
        <label><input v-model="state.config.visionInicio" :disabled="!state.config.percepción" type="checkbox"> Observar al iniciar y comprobar cambios cada 90 segundos mientras uso el PC</label>
        <p class="text-sm">La imagen completa puede incluir datos privados. La descripción caduca en tres minutos. Pausa con Ctrl + Mayús + F9 o el botón de pausa.</p>
        <div class="flex flex-wrap gap-2">
          <Button label="Guardar preferencias" @click="save" />
          <Button label="Pausar o reanudar" @click="sense('pause')" />
          <Button label="Ver estado" @click="sense('status')" />
          <input v-model="visualQuestion" maxlength="350" placeholder="Pregunta sobre la pantalla (opcional)" class="rounded-lg bg-neutral-500/10 p-2">
          <Button label="Mirar en 4 segundos" @click="sense('look')" />
        </div>
        <p class="whitespace-pre-line" role="status">{{ result || status }}</p>
      </template>
      <template v-else-if="panel==='web-search'">
        <AgencyPanel search-only />
        <button @click="router.push('/settings/modules/web-search')">Opciones originales de AIRI (red externa restringida)</button>
      </template>
      <AgencyPanel v-else-if="panel==='autonomia'" />
      <template v-else-if="panel==='pc'">
        <h3>Control del PC · Windows</h3>
        <AgencyControls />
        <p class="text-sm">Activa el PC arriba. Instalar un motor no concede permiso para ejecutar acciones.</p>
        <label>Motor de escritorio
          <select :value="state.config.openSky?'sky':'native'" @change="setDriver(($event.target as HTMLSelectElement).value==='sky')">
            <option value="native">Windows incluido</option>
            <option value="sky">OpenSky</option>
          </select>
        </label>
        <section class="flex flex-col gap-2 rounded-xl bg-neutral-500/5 p-4">
          <strong>OpenSky · {{ state.config.openSky?'Seleccionado':'Disponible' }}</strong>
          <p role="status">{{ skyStatus || 'Comprobando OpenSky…' }}</p>
          <div class="flex flex-wrap gap-2">
            <Button label="Instalar o restaurar OpenSky Desktop" :disabled="installing" @click="manageSky('install')" />
            <Button label="Buscar actualización en GitHub" :disabled="installing" @click="manageSky('update')" />
          </div>
          <p>OpenSky Desktop usa el modelo local {{ state.config.modelo }}. Para interpretar la pantalla elige un modelo visual. Autoriza cada tarea y vigila la barra de OpenSky.</p>
          <input v-model="goal" class="rounded-lg bg-neutral-500/10 p-2" maxlength="400" placeholder="Abre el Bloc de notas y escribe Hola">
          <Button label="Ejecutar objetivo con OpenSky" :disabled="!state.config.openSky||!goal.trim()||installing" @click="desktopTask" />
          <small>En el chat escribe /pc seguido del objetivo. Detener revoca el control.</small>
        </section>
        <section class="flex flex-col gap-2 rounded-xl bg-neutral-500/5 p-4">
          <strong>Prueba rápida · Navegador</strong>
          <p>Di «usa la computadora y abre dos pestañas». Para una pestaña, OpenSky busca el botón visible. Windows puede abrir Chrome, Edge o Firefox directamente.</p>
          <Button label="Probar una pestaña en blanco" @click="testTab" />
          <p v-if="result" role="status" class="whitespace-pre-line">{{ result }}</p>
        </section>
        <p>Di «lista los controles», «pulsa el botón Guardar» o «señala el botón Guardar». Las acciones requieren confirmación. Para señalar desde este panel activa Visión.</p>
        <Button label="Enumerar controles visibles en 4 s" @click="sense('inspect')" />
        <input v-model="goal" placeholder="Elemento que quieres señalar, por ejemplo la lupa" class="rounded-lg bg-neutral-500/10 p-2">
        <Button label="Activar por nombre exacto en 4 s" :disabled="!goal.trim()" @click="sense('control')" />
        <p>Escribe un control o hasta cuatro separados por →. Cambia a la ventana destino. Cada paso pide permiso y la secuencia se detiene si no se puede verificar. Comprueba la aplicación y la acción antes de aceptar.</p>
        <p>Señalar usa Visión y el cursor de Windows, independientemente del motor de botones.</p>
        <Button label="Señalar en 4 segundos y consultar antes del clic" :disabled="!goal.trim()" @click="sense('point')" />
        <Button label="Abrir controles avanzados del PC" @click="router.push('/settings/modules/mcp')" />
        <p class="whitespace-pre-line" role="status">{{ result || status }}</p>
      </template>
      <template v-else-if="panel==='discord'">
      <details open class="rounded-xl bg-neutral-500/5 p-4">
        <summary class="cursor-pointer font-semibold">Discord · {{ discord?.status || 'Sin conexión' }}</summary>
        <p>Mensajes privados sin llamada y menciones en canales de texto. Usa «olvida» para borrar el contexto de esta conversación.</p>
        <p role="status">{{ discord?.textStatus }}</p>
        <label><input v-model="state.config.textoLibreDiscord" type="checkbox"> Participación espontánea en un canal de texto</label>
        <p v-if="state.config.textoLibreDiscord">Activa Message Content Intent en Discord Developer Portal → Bot. Guarda y reconecta. Cada amigo puede escribir @Aylin participar o @Aylin silencio.</p>
        <Button label="Guardar ajustes de Discord" @click="save" />
        <p class="text-sm">Invita al bot a un servidor compartido con tu amigo. Desde la lista de miembros, abre Aylin → Mensaje. Si Discord lo impide, revisa la privacidad del servidor o prueba @Aylin hola en el canal.</p>
        <div class="mt-3 flex flex-col gap-3">
          <p>Usa un bot propio. El audio de la llamada pasa por Discord. Tus recuerdos privados quedan fuera de la conversación.</p>
          <Button label="1 · Abrir portal de Discord" @click="action('setup')" />
          <p class="text-sm">Crea una aplicación llamada Aylin. En Bot, genera un token. Pégalo aquí solo para esta sesión. Nunca uses tu contraseña.</p>
          <input v-model="botToken" type="password" autocomplete="off" placeholder="Token del bot" class="rounded-lg bg-neutral-500/10 p-2">
          <Button label="2 · Conectar bot" :disabled="waiting || !botToken" @click="action('login')" />
          <template v-if="discord?.bot">
            <Button label="3 · Invitar al servidor" @click="action('invite')" />
            <section v-if="discord.textChannels?.length" class="flex flex-col gap-2">
              <select v-model="socialRoom" class="rounded-lg bg-neutral-500/10 p-2">
                <option value="">Elige un canal para esta sesión</option>
                <option v-for="ch in discord.textChannels" :key="ch.id" :value="ch.id">{{ ch.name }}</option>
              </select>
              <Button label="Activar en este canal" :disabled="!socialRoom" @click="selectRoom(socialRoom)" />
              <Button v-if="discord.textChannel" label="Detener participación espontánea" @click="selectRoom('')" />
            </section>
            <Button label="Actualizar canales y estado"  @click="action('state')" />
            <details>
              <summary>Llamadas y permisos de voz</summary>
        <label class="block"><input v-model="state.config.bromasDiscord" type="checkbox"> Réplica juguetona ocasional al pedir silencio</label>
        <label class="block"><input v-model="state.config.iniciativaDiscord" type="checkbox"> Permitir charla libre con participantes que la soliciten</label>
        <p>Guarda antes de conectar. Cada participante puede usar @Aylin libre para conversar sin decir su nombre. @Aylin silencio absoluto corta la voz sin réplica. @Aylin parar retira la escucha.</p>
        <Button label="Guardar opciones" @click="save" />
            <label>¿A qué canal me sumo?</label>
            <select v-model="channel" class="rounded-lg bg-neutral-500/10 p-2">
              <option v-for="ch in discord.channels" :key="ch.id" :value="ch.id">{{ ch.name }}</option>
            </select>
            <select v-model="mode" class="rounded-lg bg-neutral-500/10 p-2">
              <option value="ask">Pregúntame cuando esté con amigos</option>
              <option value="auto">Puedes entrar sola si estoy con amigos en este canal</option>
              <option value="manual">Solo cuando pulse Entrar</option>
            </select>
            <Button v-if="mode !== 'manual'" :disabled="waiting || !channel" label="Activar para esta sesión" @click="action('watch')" />
            <Button :disabled="waiting || !channel" label="Entrar ahora" @click="action('join')" />
            <p class="text-sm">En el chat de voz, cada participante puede mencionar al bot con «@Aylin escuchar», decir «Aylin» al preguntar y usar «@Aylin parar» para retirarse. «@Aylin silencio» corta el audio actual. También puedes decir «Aylin, silencio» si activaste la escucha.</p>
            <Button label="Salir y cancelar entradas" @click="action('leave')" />
            </details>
            <Button label="Desconectar bot" @click="action('off')" />
          </template>
        </div>
      </details>
      </template>
      <template v-else-if="panel==='memoria'">
      <section class="flex flex-col gap-3">
        <h3 class="font-semibold">Memoria y rendimiento</h3>
        <label v-for="[key, label] in switches" :key="key" class="flex items-center justify-between gap-4 rounded-lg bg-neutral-500/5 p-3">
          <span>{{ label }}</span><input v-model="state.config[key]" type="checkbox">
        </label>
        <label class="flex items-center justify-between gap-4">Máximo de recuerdos
          <input v-model.number="state.config.retención" class="w-24 rounded-lg bg-neutral-500/10 p-2" type="number" min="20" max="3000">
        </label>
      </section>
      <details class="rounded-xl bg-neutral-500/5 p-4">
        <summary class="cursor-pointer font-semibold">Qué he aprendido · {{ state.insights.stance }}</summary>
        <p>Patrones de charla en 28 días. Se necesitan tres días distintos y una aparición en los últimos diez.</p>
        <p v-for="r in state.insights.routines" :key="r.topic+r.period">{{ r.active ? '●' : '○' }} {{ r.topic }} · {{ r.period }} · {{ r.days }} días ({{ r.recent }} esta última semana)</p>
        <p v-for="v in state.insights.preferences" :key="v">Dijiste «{{ v }}»</p>
        <p v-for="(v,i) in state.insights.changes" :key="i">{{ v.trait }} {{ v.shift > 0 ? '+' : '' }}{{ v.shift }} por señales de {{ v.days }} días</p>
        <p v-for="a in state.insights.arcs" :key="a.topic">{{ a.topic }} · {{ new Date(a.first).toLocaleDateString('es') }} → {{ new Date(a.last).toLocaleDateString('es') }} · {{ a.days }} días</p>
      </details>
      <details>
        <summary class="cursor-pointer font-semibold">Historia compartida · {{ state.episodes.length }} episodios recientes</summary>
        <Button label="Actualizar diario" @click="refresh" />
        <div v-for="r in state.reflections" :key="r.source" class="my-3 text-sm">
          <strong>{{ r.shared === 0 ? 'Nota privada' : 'Idea' }} · {{ r.stage }} {{ r.topic }} · {{ new Date(r.created).toLocaleString('es') }}</strong>
          <p>{{ r.thought }}</p>
        </div>
        <article v-for="e in state.episodes" :key="e.start" class="my-3 rounded-lg bg-neutral-500/10 p-3">
          <strong>{{ new Date(e.start).toLocaleString('es') }} · {{ e.count }} recuerdos</strong>
          <p>{{ e.summary }}</p>
          <small>{{ e.tone }} · {{ e.topics.join(' · ') }}</small>
        </article>
      </details>
      <section class="flex flex-col gap-3">
        <h3 class="font-semibold">Recuerdos y curiosidad</h3>
        <p class="text-sm text-neutral-500">Intereses: {{ state.interests.join(', ') || 'Aún no hay datos' }}</p>
        <p class="text-sm text-neutral-500">Horas frecuentes: {{ state.habits.map(x => x.h + ':00 (' + x.days + ' días)').join(', ') || 'Aún no hay patrones' }}</p>
        <Button label="Actualizar recuerdos" @click="refresh" />
        <label class="flex flex-col gap-2">Añadir un recuerdo
          <select v-model="kind" class="rounded-lg bg-neutral-500/10 p-2">
            <option value="recuerdo">Recuerdo</option>
            <option v-if="state.config.percepción" value="entorno">Observación manual del entorno</option>
          </select>
          <textarea v-model="note" class="rounded-lg bg-neutral-500/10 p-2" maxlength="2000" />
        </label>
        <Button label="Añadir" :disabled="!note.trim()" @click="addNote" />
        <div v-for="event in state.events.slice(0, 30)" :key="event.id" class="flex flex-col gap-1 rounded-lg bg-neutral-500/10 p-3">
          <small>{{ new Date(event.t).toLocaleString('es') }}</small>
          <p class="whitespace-pre-wrap break-words">{{ event.note || event.text }}</p>
          <p v-if="event.reply" class="text-sm">Aylin · {{ event.reply }}</p>
          <p v-if="event.question"  class="text-sm text-neutral-500">{{ event.question }}</p>
          <Button label="Eliminar recuerdo" @click="remove(event.id)" />
        </div>
        <Button v-if="!clearConfirm" label="Borrar memoria cognitiva" @click="clearConfirm = true" />
        <div v-else class="flex flex-col gap-2">
          <p>¿Eliminar todos los recuerdos cognitivos? El historial de chats se gestiona aparte.</p>
          <Button label="Sí, borrar todos" @click="remove('all')" />
          <Button label="Cancelar" @click="clearConfirm = false" />
        </div>
      </section>
      </template>
      <template v-else-if="panel==='taller'">
        <h3>Iniciativa y creatividad</h3>
        <label><input v-model="state.config.autonomía" type="checkbox"> Autonomía e intereses propios</label>
        <label><input v-model="state.config.ideasPrivadas" type="checkbox"> Guardar ideas creativas en las pausas aunque no intervenga</label>
        <small>Sin avisos para ideas privadas. Requiere memoria y diario. Usa el mismo Ollama y respeta el horario de silencio.</small>
        <label><input v-model="state.config.iniciativaLibre" type="checkbox"> Retomar temas por mi cuenta durante pausas</label>
        <p class="text-sm">Necesita memoria y diario. Las notificaciones pueden mostrar recuerdos personales. Si activas la voz, también los leeré.</p>
        <label>Intervalo mínimo · {{ state.config.intervalo }} minutos
          <input v-model.number="state.config.intervalo" type="range" min="5" max="180" step="5" class="w-full">
        </label>
        <div>Silencio desde <input v-model.number="state.config.desde" class="w-14 bg-transparent" min="0" max="23" type="number"> hasta <input v-model.number="state.config.hasta" class="w-14 bg-transparent" min="0" max="23" type="number"> h</div>
          <Button label="Retomar un recuerdo" @click="sense('reflect')" />
        <p class="whitespace-pre-line" role="status">{{ result || status }}</p>
        <h3 class="font-semibold">Taller creativo</h3>
        <label><input v-model="state.config.ausente" type="checkbox"> Avanzar en privado tras cinco minutos de ausencia</label>
        <p class="text-sm">Requiere taller e ideas privadas. Sin voz ni avisos durante la ausencia. Se detiene al bloquear el equipo.</p>
        <label><input v-model="state.config.taller" type="checkbox"> Permitir proyectos creativos propios</label>
        <p class="text-sm">Requiere memoria y diario. Guarda y avanza tres veces para probarlo. Activa las ideas privadas o la iniciativa para que avance en las pausas. Solo los resultados finales pueden generar avisos.</p>
        <div class="flex flex-wrap gap-2">
          <Button label="Guardar ajustes" :disabled="saving" @click="save" />
          <Button :label="workshopBusy ? 'Creando…' : 'Avanzar una etapa'" :disabled="workshopBusy || saving" @click="workshop()" />
          <Button label="Actualizar" @click="refresh" />
        </div>
        <p role="status" class="text-sm">{{ workshopResult || status }}</p>
        <article v-for="piece in state.pieces.slice(0,6)" :key="piece.id" class="rounded-lg bg-neutral-500/10 p-3">
          <strong>{{ piece.topic }} · {{ ['Boceto','Giro','Resultado'][piece.step] }}</strong>
          <p>{{ piece.body }}</p>
          <small>{{ new Date(piece.created).toLocaleString('es') }}</small>
        </article>
        <Button v-if="state.pieces.length && !eraseWorkshop" label="Borrar taller" @click="eraseWorkshop=true" />
        <div v-if="eraseWorkshop" class="flex gap-2">
          <Button label="Eliminar todas las piezas" :disabled="workshopBusy" @click="workshop(true)" />
          <Button label="Cancelar" @click="eraseWorkshop=false" />
        </div>
      </template>
      <template v-else>
        <h3>Mente · Identidad y comportamiento</h3>
        <label><input v-model="state.config.filosófica" type="checkbox"> Curiosidad y dilemas filosóficos</label>
      <div class="flex flex-wrap gap-2">
        <Button label="Traviesa y directa" @click="preset(true)" />
        <Button label="Tranquila y reflexiva" @click="preset(false)" />
        <Button label="Guardar cambios" @click="save" />
      </div>
      <p v-if="status" class="text-sm">{{ status }}</p>
      <label class="flex flex-col gap-2">Nombre
        <input v-model="state.config.nombre" class="rounded-lg bg-neutral-500/10 p-2" maxlength="80">
      </label>
      <label>Edad del personaje femenino
        <input v-model.number="state.config.edad" class="w-20 rounded-lg bg-neutral-500/10 p-2" type="number" min="18" max="99">
      </label>
      <section class="flex flex-col gap-2">Ejemplos de cómo quieres que hable
        <label><input v-model="state.config.chatInformal" type="checkbox"> Chat informal · ritmo de conversación, muestras y expresiones peruanas suaves</label>
        <label><input v-model="state.config.estiloVivo" type="checkbox"> Aprender expresiones y bromas del diario privado</label>
        <details v-if="state.config.estiloVivo && state.config.memoria && state.config.diario && state.config.chatInformal">
          <summary>Expresiones de Aylin · {{ state.firma.length }}</summary>
          <p>Señales de hasta 180 días, limitadas a los últimos {{ state.config.retención }} registros. Di «no repitas» seguido de la frase para retirarla.</p>
          <p v-if="state.ritmo">Ritmo aprendido · {{ state.ritmo }}</p>
          <p v-for="item in state.firma.slice(0,24)" :key="item.source">
            «{{ item.phrase }}» · {{ item.stage }} · {{ item.days }} días · {{ item.likes }} reacciones favorables · recuerdo #{{ item.source }}
          </p>
        </details>
        <textarea aria-label="Ejemplos de conversación" v-model="state.config.muestras" class="min-h-28 rounded-lg bg-neutral-500/10 p-2" maxlength="400" />
        <small>Usa diálogos breves. Se guardan localmente como ejemplos para el chat personal.</small>
      </section>
      <label class="flex flex-col gap-2">Estilo y voz interior
        <textarea v-model="state.config.vozInterior" class="min-h-24 rounded-lg bg-neutral-500/10 p-2" maxlength="800" />
      </label>
        <h3 class="font-semibold">Autocrítica · Aylin 1.0</h3>
        <label><input v-model="state.config.ensayos" type="checkbox"> Probar ajustes de conversación reversibles</label>
        <p>{{ state.revision.label }} · {{ state.revision.phase }} · {{ state.revision.attempts }} respuestas · {{ state.revision.votes }} aprobaciones</p>
        <p v-if="state.revision.guide">{{ state.revision.guide }}</p>
        <p class="text-sm">Requiere memoria, diario y chat informal. Di «así sí» o «así no» después de una respuesta. Desmarca y guarda para reiniciar los ensayos.</p>
        <details>
          <summary class="cursor-pointer font-semibold">Cómo he cambiado al conversar</summary>
          <p v-if="!state.learning.learned.length">Prueba a decir «Sé más breve» o «No me des la razón». Actualiza el panel cuando termine de responder.</p>
          <p v-for="rule in state.learning.learned" :key="rule.name">{{ rule.rule }} · recuerdo {{ rule.source }}</p>
          <p v-for="link in state.learning.links" :key="link.topic">{{ link.topic }} · {{ link.days }} días · «{{ link.anchor }}»</p>
          <p>Correcciones recientes detectadas · {{ state.learning.errors.length }}</p>
        </details>
      <section class="flex flex-col gap-3 rounded-xl bg-neutral-500/5 p-4">
        <h3 class="font-semibold">Vida interior · {{ state.life.stance }}</h3>
        <p class="text-sm">Simulación local · Iniciativa {{ state.life.initiative }} · Atrevimiento {{ state.life.bold }} · Última señal {{ state.life.lastSignal || 'sin señales claras' }}</p>
        <div class="grid grid-cols-2 gap-3">
          <label v-for="(level, name) in state.life.mixed" :key="name" class="flex flex-col capitalize">
            {{ name }} · {{ level }}
            <progress class="w-full" max="100" :value="level" />
          </label>
        </div>
        <details>
          <summary class="cursor-pointer font-semibold">Ajustar mi carácter</summary>
          <p class="text-sm">La timidez reduce la iniciativa y la expresión del orgullo. Persistencia regula cuánto dura el malestar. Ritmo varía la energía según la hora.</p>
          <label v-for="(_, key) in state.config.carácter" :key="key" class="my-2 flex flex-col capitalize">
            {{ key }} · {{ state.config.carácter[key] }}
            <input v-model.number="state.config.carácter[key]" type="range" min="0" max="100">
          </label>
          <Button label="Guardar carácter" @click="save" />
        </details>
        <details>
          <summary class="cursor-pointer font-semibold">Mis intereses y planes</summary>
          <p v-if="!state.life.projects.length">Activa autonomía y diario para formar proyectos creativos a partir de las conversaciones.</p>
          <p v-for="item in state.life.projects" :key="item.name">{{ item.stage }} · {{ item.name }} ({{ item.days }} días)</p>
          <p v-for="item in state.life.weekly" :key="item.name">Este día de la semana · {{ item.name }} en {{ item.days }} ocasiones</p>
          <p v-for="item in state.life.open" :key="item.name">Pendiente de confirmar · {{ item.name }}</p>
        </details>
        <details>
          <summary class="cursor-pointer font-semibold">Momentos destacados por día</summary>
          <article v-for="entry in state.life.journal" :key="entry.source" class="my-2">
            <strong>{{ new Date(entry.t).toLocaleDateString('es') }} · {{ entry.count }} turnos</strong>
            <p>{{ entry.summary }}</p>
          </article>
        </details>
      </section>
      <section class="flex flex-col gap-3">
        <h3 class="font-semibold">Personalidad</h3>
        <label v-for="[key, label] in sliders" :key="key" class="flex flex-col gap-1">
          <span class="flex justify-between">{{ label }} <span>{{ state.config[key] }}%</span></span>
          <input v-model.number="state.config[key]" type="range" min="0" max="100">
        </label>
        <label v-for="(_, trait) in state.config.rasgos" :key="trait" class="flex flex-col gap-1">
          <span class="flex justify-between capitalize">{{ trait }} <span>{{ state.config.rasgos[trait] }} · actual {{ state.current[trait] }}</span></span>
          <input v-model.number="state.config.rasgos[trait]" type="range" min="0" max="100">
        </label>
      </section>
      <section class="flex flex-col gap-3">
        <h3 class="font-semibold">Estado emocional simulado</h3>
        <label v-for="(_, mood) in state.config.ánimo" :key="mood" class="flex flex-col gap-1">
          <span class="flex justify-between capitalize">{{ mood }} <span>{{ state.config.ánimo[mood] }} · actual {{ state.mood[mood] }}</span></span>
          <input v-model.number="state.config.ánimo[mood]" type="range" min="0" max="100">
        </label>
      </section>
      </template>
      <Button v-if="!['modelo','oido','pc','autonomia','web-search'].includes(panel)" label="Guardar cambios" :disabled="saving" @click="save" />
    </div>
    <p v-if="status" role="status" class="text-sm">{{ status }}</p>
  </div>
</template>

<route lang="yaml">
meta:
  layout: settings
  title: Aylin
  description: Identidad y personalidad
  settingsEntry: false
  order: 1
  icon: i-lucide:brain
</route>
