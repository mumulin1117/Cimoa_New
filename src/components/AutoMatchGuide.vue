<script setup>
import { ref } from 'vue'
import { AUTO_MATCH_GUIDE_TARGETS } from '@/utils/autoMatchGuideLayout.js'
import SpotlightGuide from './SpotlightGuide.vue'

defineProps({ open: { type: Boolean, default: false }, step: { type: Number, default: 0 }, busy: { type: Boolean, default: false }, error: { type: String, default: '' } })
const emit = defineEmits(['next', 'back', 'skip', 'relayout'])
const spotlight = ref(null)
const steps = Object.freeze([
  { title: 'Take your time', description: 'Meet someone from your campus, starting with how they introduce themselves.', action: 'Show me how', icon: 'mic' },
  { title: 'Introduce yourself once', description: 'Say a little about you, in your own words.', action: 'Next', icon: 'mic' },
  { title: 'You decide after listening', description: 'Their photo comes into focus as you listen.', action: 'Next', icon: 'people' },
  { title: 'A match is only the beginning', description: 'You both decide whether to talk.', action: 'Got it', icon: 'people' },
])
defineExpose({ remeasure: () => spotlight.value?.remeasure() })
</script>

<template>
  <SpotlightGuide ref="spotlight" :open="open" :step="step" :busy="busy" :error="error" :steps="steps" :targets="AUTO_MATCH_GUIDE_TARGETS" @next="emit('next')" @back="emit('back')" @skip="emit('skip')" @relayout="emit('relayout', $event)" />
</template>
