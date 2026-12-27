<script setup lang="ts">
import type { AylinState, SocialState } from '../../../../../shared/aylin'

import { errorMessageFrom } from '@moeru/std'
import { useElectronEventaInvoke } from '@proj-airi/electron-vueuse'
import { Button, SettingsCard } from '@proj-airi/ui'
import { onMounted, ref } from 'vue'

import { aylinSettings, aylinState, social } from '../../../../../shared/aylin'

const read = useElectronEventaInvoke(aylinState)
const write = useElectronEventaInvoke(aylinSettings)
const invoke = useElectronEventaInvoke(social)

const config = ref<AylinState['config']>()
const voice = ref<SocialState>()
const busy = ref(false)
const message = ref('')

async function run(task: () => Promise<void>) {
  busy.value = true
  message.value = ''
  try {
    await task()
  }
  catch (error) {
    message.value = errorMessageFrom(error) ?? 'No se pudo completar la acción.'
  }
  finally {
    busy.value = false
  }
}

async function refresh(op: 'state' | 'interrupt' | 'test' = 'state') {
  voice.value = await invoke({ op })
}

async function save() {
  if (!config.value)
    return
  // Only the voice fields are sent, so this card does not overwrite other settings.
  const { vozWindows, vozQwen, vozNatural, locutor, velocidad } = config.value
  await write({ vozWindows, vozQwen, vozNatural, locutor, velocidad })
  message.value = 'Voz guardada en tu PC.'
}

onMounted(() => run(async () => {
  config.value = (await read()).config
  await refresh()
}))
</script>

<template>
  <SettingsCard class="mb-6">
    <div :class="['flex flex-col gap-3']">
      <h2 :class="['text-lg md:text-2xl']">
        Voz local de Aylin
      </h2>
      <p :class="['text-sm text-neutral-500']">
        Esta es la voz que usa Aylin. Los proveedores de abajo pertenecen a AIRI. Desactívalos para no oír dos voces.
      </p>
      <p role="status" :class="['text-sm']">
        {{ message || voice?.voiceStatus || 'Sin lecturas todavía.' }}
      </p>
      <template v-if="config">
        <label><input v-model="config.vozWindows" type="checkbox"> Usar directamente la voz instalada de Windows</label>
        <template v-if="!config.vozWindows">
          <label><input v-model="config.vozQwen" type="checkbox"> Qwen3-TTS · voz propia en escritorio (requiere -ConVozQwen y companion/mi-voz.wav)</label>
          <label><input v-model="config.vozNatural" type="checkbox"> Kokoro · Dora en español (CPU)</label>
          <select v-if="!config.vozNatural" v-model.number="config.locutor" :class="['rounded-lg bg-neutral-500/10 p-2']">
            <option :value="0">
              Sharvard · Voz 1
            </option>
            <option :value="1">
              Sharvard · Voz 2
            </option>
          </select>
        </template>
        <p :class="['text-sm text-neutral-500']">
          Si falla el motor elegido, se intenta con Piper y después con Windows.
        </p>
        <label>Velocidad · {{ config.velocidad }} %
          <input v-model.number="config.velocidad" :class="['w-full']" type="range" min="75" max="135">
        </label>
        <div :class="['flex flex-wrap gap-2']">
          <Button label="Guardar voz" :disabled="busy" @click="run(save)" />
          <Button label="Guardar y escuchar" :disabled="busy" @click="run(async () => { await save(); await refresh('test') })" />
          <Button label="Detener lectura" @click="run(() => refresh('interrupt'))" />
          <Button label="Ver estado de la lectura" :disabled="busy" @click="run(() => refresh())" />
        </div>
      </template>
    </div>
  </SettingsCard>
</template>
