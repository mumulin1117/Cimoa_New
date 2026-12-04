<script setup>
import { ref } from 'vue'
import { AUTO_MATCH_GUIDE_TARGETS } from '@/utils/autoMatchGuideLayout.js'
import SpotlightGuide from './SpotlightGuide.vue'

defineProps({ open: { type: Boolean, default: false }, step: { type: Number, default: 0 }, busy: { type: Boolean, default: false }, error: { type: String, default: '' } })
const emit = defineEmits(['next', 'back', 'skip', 'relayout'])
const spotlight = ref(null)
const steps = Object.freeze([
  { title: 'Today on campus', description: 'When there’s a campus event today, tap it for details. Your connections are just below. The lightning button opens matching.', action: 'Explore matching', icon: 'lightning' },
  { title: 'Who would you like to meet?', description: 'Tap the filter at the bottom right to choose your match preferences.', action: 'Next', icon: 'people' },
  { title: 'Let them hear your introduction', description: 'Record or review your introduction before joining the pool. When you meet someone, listen to their story to reveal their photos.', action: 'Next', icon: 'mic' },
  { title: 'You both decide', description: 'After listening, decide whether you want to connect. If you both accept, you can chat from Home.', action: 'Got it', icon: 'message' },
])
defineExpose({ remeasure: () => spotlight.value?.remeasure() })
</script>

<template>
  <SpotlightGuide ref="spotlight" :open="open" :step="step" :busy="busy" :error="error" :steps="steps" :targets="AUTO_MATCH_GUIDE_TARGETS" @next="emit('next')" @back="emit('back')" @skip="emit('skip')" @relayout="emit('relayout', $event)" />
</template>
