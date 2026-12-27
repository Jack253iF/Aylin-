<script setup lang="ts">
import SharedSpeech from '@proj-airi/stage-pages/pages/settings/modules/speech.vue'

import AylinVoice from './components/aylin-voice.vue'
</script>

<template>
  <AylinVoice />
  <SharedSpeech />
</template>

<route lang="yaml">
meta:
  layout: settings
  titleKey: settings.pages.modules.speech.title
  subtitleKey: settings.title
  stageTransition:
    name: slide
</route>
