<script setup lang="ts">
import type { AylinState } from '../../../shared/aylin'
import { useElectronEventaInvoke } from '@proj-airi/electron-vueuse'
import { Button } from '@proj-airi/ui'
import { onMounted, ref } from 'vue'
import { aylinForget, aylinRemember, aylinSettings, aylinState } from '../../../shared/aylin'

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
  ['percepción', 'Permitir observaciones de entorno añadidas manualmente'],
  ['autonomía', 'Preguntas e intereses propios durante la conversación'],
  ['filosófica', 'Curiosidad y dilemas filosóficos'],
  ['análisisDetallado', 'Análisis profundo (más uso de GPU/RAM)'],
] as const
const sliders = [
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
    state.value = await write(JSON.parse(JSON.stringify(state.value.config)))
    status.value = 'Configuración guardada en tu PC.'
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
onMounted(refresh)
</script>

<template>
  <div class="flex flex-col gap-5 pb-12">
    <p class="text-sm text-neutral-500">
      Aylin utiliza el modelo que elijas en los ajustes normales de Ollama. Los recuerdos y estados se guardan únicamente en tu computadora. El modo ligero no ejecuta una segunda inferencia.
    </p>
    <div v-if="state" class="flex flex-col gap-5">
      <label class="flex flex-col gap-2">Nombre
        <input v-model="state.config.nombre" class="rounded-lg bg-neutral-500/10 p-2" maxlength="80">
      </label>
      <label class="flex flex-col gap-2">Estilo y voz interior
        <textarea v-model="state.config.vozInterior" class="min-h-24 rounded-lg bg-neutral-500/10 p-2" maxlength="800" />
      </label>
      <section class="flex flex-col gap-3">
        <h3 class="font-semibold">Memoria y rendimiento</h3>
        <label v-for="[key, label] in switches" :key="key" class="flex items-center justify-between gap-4 rounded-lg bg-neutral-500/5 p-3">
          <span>{{ label }}</span><input v-model="state.config[key]" type="checkbox">
        </label>
        <label class="flex items-center justify-between gap-4">Máximo de recuerdos
          <input v-model.number="state.config.retención" class="w-24 rounded-lg bg-neutral-500/10 p-2" type="number" min="20" max="3000">
        </label>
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
      <Button label="Guardar cambios" :disabled="saving" @click="save" />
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
          <p v-if="event.question" class="text-sm text-neutral-500">{{ event.question }}</p>
          <Button label="Eliminar recuerdo" @click="remove(event.id)" />
        </div>
        <Button v-if="!clearConfirm" label="Borrar memoria cognitiva" @click="clearConfirm = true" />
        <div v-else class="flex flex-col gap-2">
          <p>¿Eliminar todos los recuerdos cognitivos? El historial de chats se gestiona aparte.</p>
          <Button label="Sí, borrar todos" @click="remove('all')" />
          <Button label="Cancelar" @click="clearConfirm = false" />
        </div>
      </section>
    </div>
    <p v-if="status" role="status" class="text-sm">{{ status }}</p>
  </div>
</template>

<route lang="yaml">
meta:
  layout: settings
  title: Mente de Aylin
  description: Personalidad, emociones, recuerdos y rendimiento
  settingsEntry: true
  order: 1
  icon: i-lucide:brain
</route>
