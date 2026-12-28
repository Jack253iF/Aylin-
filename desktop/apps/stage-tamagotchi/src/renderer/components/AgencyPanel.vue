<script setup lang="ts">
import { useElectronEventaInvoke } from '@proj-airi/electron-vueuse'
import { onMounted,onUnmounted,ref } from 'vue'
import { agencyAction } from '../../shared/aylin'
import type { AgencyRequest, AgencyState } from '../../shared/aylin'
import AgencyControls from './AgencyControls.vue'
defineProps<{searchOnly?:boolean}>()
const query=ref('')
const research=ref<AgencyState['research']>()
const invoke=useElectronEventaInvoke(agencyAction)
const state=ref<AgencyState>(),client=ref(''),key=ref(''),error=ref(''),waiting=ref(false)
const form=ref({enabled:false,topics:'',web:false,mode:'draft',hours:12})
let timer:ReturnType<typeof setInterval>
async function send(q:AgencyRequest){
  if(q.op==='status'&&waiting.value)return
  if(q.op!=='status')waiting.value=true
  try{
    if(q.op!=='status')error.value=''
    if(q.op==='search')research.value=undefined
    const s=await invoke(q)
    if(q.op==='search')research.value=s.research
    if(!state.value||q.op!=='status'||state.value.enabled!==s.enabled||state.value.mode!==s.mode){
      form.value={enabled:s.enabled,topics:s.topics,web:s.web,mode:s.mode,hours:s.hours}
    }
    state.value=s
  }catch(e){error.value=String(e)}
  finally{if(q.op!=='status')waiting.value=false; if(q.op==='key')key.value=''}
}
function save(){
  if(form.value.mode==='auto'&&!window.confirm('¿Permitir a Aylin publicar reflexiones originales sin revisión en @'+state.value?.user+'? Máximo una cada 24 horas. Los filtros pueden equivocarse.'))return
  void send({op:'save',...form.value})
}
onMounted(()=>{void send({op:'status'});timer=setInterval(()=>void send({op:'status'}),5000)})
onUnmounted(()=>clearInterval(timer))
</script>
<template>
  <div class="flex flex-col gap-3">
    <h3>{{ searchOnly?'Búsqueda web · Brave y Ollama':'Autonomía · Mantener activa mi cuenta de X' }}</h3>
    <AgencyControls />
    <p role="status">{{ error || (waiting||state?.busy?'Trabajando…':state?.status) }}</p>
    <template v-if="state">
      <p v-if="!searchOnly">Funciona con Aylin abierta, incluso minimizada. Respeta el horario de silencio y la autonomía de Mente. El control del PC es independiente.</p>
      <fieldset :disabled="waiting||state.busy" class="flex flex-col gap-3">
        <details v-if="!searchOnly">
          <summary>Cuenta de X · {{ state.user?'@'+state.user:'sin conexión' }}</summary>
          <p>Configura una aplicación de escritorio pública de X con escritura y retorno exacto http://127.0.0.1:8766/callback. Se abrirá tu navegador. La API puede generar cargos.</p>
          <template v-if="!state.user">
            <input v-model.trim="client" placeholder="Client ID público de X">
            <button @click="send({op:'connect',client})">Conectar X</button>
          </template>
          <button v-else @click="send({op:'disconnect'})">Retirar cuenta de este equipo</button>
        </details>
        <details :open="searchOnly">
          <summary>Investigación web · {{ state.brave?'Brave configurado':'opcional' }}</summary>
          <p>Brave recibe solo el tema elegido. Aylin analiza fragmentos de diferentes sitios con Ollama. Las búsquedas pueden generar cargos.</p>
          <input v-model.trim="key" type="password" autocomplete="off" placeholder="Clave de Brave Search">
          <button :disabled="!key" @click="send({op:'key',key})">Guardar clave</button>
          <button v-if="state.brave" @click="send({op:'key',key:''})">Quitar clave</button>
        </details>
        <template v-if="searchOnly">
          <input v-model="query" maxlength="200" placeholder="Consulta pública sin datos personales">
          <button :disabled="!state.brave||!query.trim()" @click="send({op:'search',query})">Buscar y comparar fuentes</button>
          <article v-if="research">
            <p>{{ research.summary }}</p>
            <p v-for="s in research.sources" :key="s.url" class="my-2 break-words">{{ s.url }} · {{ s.snippet }}</p>
          </article>
        </template>
        <template v-else>
        <label>Temas públicos separados por punto y coma
          <textarea v-model="form.topics" maxlength="280" class="w-full rounded-lg bg-neutral-500/10 p-2" />
        </label>
        <label><input v-model="form.web" type="checkbox" :disabled="!state.brave"> Investigar antes de redactar (siempre exige revisión)</label>
        <select v-model="form.mode">
          <option value="draft">Solo borradores locales</option>
          <option value="review">X · Pedir autorización para cada texto</option>
          <option value="auto">X · Automático solo para reflexiones sin web</option>
        </select>
        <label><input v-model="form.enabled" type="checkbox"> Tomar la iniciativa en segundo plano</label>
        <select v-model.number="form.hours"><option v-for="h in [1,6,12,24,48]" :key="h" :value="h">Evaluar cada {{ h }} h</option></select>
        <p>Máximo un envío en 24 h. Un borrador pendiente pausa el siguiente ciclo. Guardar programa el primer intento en aproximadamente un minuto.</p>
        <button @click="save">Guardar permisos y objetivo</button>
        <button @click="send({op:'preview'})">Probar ahora con los ajustes guardados · sin publicar</button>
        </template>
      </fieldset>
      <template v-if="!searchOnly">
      <p v-if="state.enabled">Próxima evaluación a partir de {{ new Date(state.next).toLocaleString('es') }}</p>
      <article v-for="row in state.items" :key="row.id" class="rounded-xl bg-neutral-500/10 p-3">
        <small>{{ new Date(row.created).toLocaleString('es') }} · {{ row.topic }} · {{ ({draft:'Borrador',sending:'Por verificar',verified:'Verificado',discarded:'Archivado'} as Record<string,string>)[row.stage] }}</small>
        <p>{{ row.text }}</p>
        <p v-if="row.remote">https://x.com/{{ row.user }}/status/{{ row.remote }}</p>
        <details v-if="row.sources.length"><summary>Fuentes consultadas</summary><p v-for="s in row.sources" :key="s.url" class="break-words">{{ s.url }} · {{ s.snippet }}</p></details>
        <button v-if="row.stage==='draft'&&state.mode!=='draft'&&state.user" :disabled="waiting" @click="send({op:'approve',id:row.id})">Publicar este texto en @{{ state.user }}</button>
        <button v-if="row.stage==='sending'&&row.remote" @click="send({op:'verify',id:row.id})">Verificar sin reenviar</button>
        <button v-if="['draft','sending'].includes(row.stage)" @click="send({op:'discard',id:row.id})">Archivar sin enviar</button>
      </article>
      </template>
    </template>
  </div>
</template>
<style scoped>
fieldset button,article button,select,input:not([type=checkbox]){padding:.55rem .8rem;border-radius:.7rem;background:rgba(20,165,155,.12);margin:.2rem}
button:disabled{opacity:.45}
summary,button{cursor:pointer}
</style>
