<script setup lang="ts">
import { useElectronEventaInvoke } from '@proj-airi/electron-vueuse'
import { onMounted,onUnmounted,ref } from 'vue'
import { agencyAction } from '../../shared/aylin'
const enabled=import.meta.env.VITE_AYLIN_LOCAL==='true'
const invoke=useElectronEventaInvoke(agencyAction)
const pc=ref<boolean>(),error=ref('')
let timer:ReturnType<typeof setInterval>|undefined
let generation=0
async function change(op:'permissions'|'pc'|'stop'){
  const id=++generation
  try{
    const result=await invoke({op,value:!pc.value})
    if(id===generation){pc.value=result.pc;error.value=''}
  }catch{error.value='Sin conexión'}
}
onMounted(()=>{
  if(!enabled)return
  void change('permissions')
  timer=setInterval(()=>void change('permissions'),3000)
})
onUnmounted(()=>clearInterval(timer))
</script>
<template>
  <div v-if="enabled" class="flex shrink-0 items-center gap-1 text-xs" style="-webkit-app-region:no-drag">
    <button class="rounded-lg px-2 py-1" :class="pc?'bg-green-500/25':'bg-neutral-500/15'" :disabled="pc===undefined" :aria-pressed="pc" title="Permitir o bloquear acciones del PC" @click.stop="change('pc')">{{ error || (pc?'PC activo':'PC bloqueado') }}</button>
    <button class="rounded-lg bg-red-500/20 px-2 py-1" title="Bloquear PC y detener tareas y envíos de X" @click.stop="change('stop')">■ Detener</button>
  </div>
</template>
