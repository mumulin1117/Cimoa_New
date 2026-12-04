<script setup>
import { computed, ref } from 'vue'
import { use_app_store } from '@/stores/store.js'
import SpotlightGuide from './SpotlightGuide.vue'

const props = defineProps({
  open: { type: Boolean, default: false },
  step: { type: Number, default: 0 },
  busy: { type: Boolean, default: false },
  error: { type: String, default: '' },
  nextDisabled: { type: Boolean, default: false },
  mode: { type: String, default: 'text' },
  targetUserId: { type: String, default: '' },
  blockedReason: { type: String, default: '' },
})
const emit = defineEmits(['next', 'back', 'skip', 'relayout'])
const spotlight = ref(null)
const voice = computed(() => props.mode === 'voice')
const store = use_app_store()
const last_step = computed(() => store.discover_guide_last_step)
const primary = computed(() => store.current_discover_voice && store.introduction_context(store.current_discover_voice.user_id).primary)
const greeting_label = computed(() => primary.value?.label)
const restricted = computed(() => !!primary.value?.error)
const needs_introduction = computed(() => store.discover_guide_greeting?.destination === '/pages/profile/voice-intro')
const greeting_copy = computed(() => {
  if (restricted.value) return 'This introduction isn’t available right now. Choose Meet Next to hear someone else.'
  if (needs_introduction.value) return 'You’ve heard their story. Add your own voice introduction before saying hi, or choose Meet Next.'
  if (greeting_label.value === 'Chat') return 'You’re already connected. The message icon opens your chat. Meet Next shows another person.'
  if (greeting_label.value === 'Waiting for reply') return 'Your hello is waiting for a reply. Choose Meet Next to hear another introduction.'
  if (greeting_label.value === 'View request' || greeting_label.value === 'View match') return 'The icon at the top right opens your request or match. Choose Meet Next to hear another introduction.'
  if (last_step.value === 6) return 'The message icon opens their questions. Pick one to say hi, or choose Meet Next to hear someone else.'
  return 'To say hi, listen until their photos are clear and add your own introduction. Or choose Meet Next to hear someone else.'
})
const steps = computed(() => {
  if (last_step.value === 0) return [
    { title: 'Find people on campus', description: 'Campus introductions appear here. While you wait, explore events to see who’s going.', action: 'Got it', icon: 'people' },
  ]
  const unlocked = store.profile_is_unlocked(props.targetUserId)
  return [
    { title: 'Listen to their story', description: unlocked ? 'Their photos are already unlocked. Tap the card or View Profile to see more.' : 'Tap play to hear their introduction. Their avatar and photos come into focus as you listen. Tap the card or View Profile to learn more.', action: 'View Profile', icon: 'mic' },
    { title: 'Get to know them', description: unlocked ? 'Tap a photo to open the gallery. You can play their introduction whenever you like.' : 'Listen here too, then swipe through their unlocked photos. Return to Find when you’re ready.', action: 'Back to Find', icon: 'person' },
    { title: 'Say hi or meet someone else', description: greeting_copy.value, action: last_step.value === 2 ? 'Got it' : 'Choose a question', icon: 'message' },
    { title: 'Pick something you’d love to answer', description: 'Tap one of their questions below. Your choice gives your introduction a natural place to begin.', action: 'Next', icon: 'support' },
    { title: 'Your voice. Your words.', description: 'Choose Text or Voice below. You can change your mind before sending anything.', action: 'Open your answer', icon: voice.value ? 'mic' : 'support' },
    { title: voice.value ? 'Let your personality come through' : 'A small answer can start something', description: voice.value ? 'When you’re ready, record your answer here. You’ll be able to listen, delete or record again before continuing.' : 'Write your answer here when you’re ready. Keep it personal, thoughtful and true to you.', action: 'Next', icon: voice.value ? 'mic' : 'support' },
    { title: 'You’re in control of the next step', description: voice.value ? 'Review your voice introduction, then confirm the 10-coin cost before sending. After you send, look for Waiting for reply. Chat opens only when you connect.' : 'Sending a text introduction costs 10 coins. You’ll review the cost before confirming. After you send, look for Waiting for reply. Chat opens only when you connect.', action: 'Got it', icon: 'people' },
  ].slice(0, last_step.value + 1)
})
const targets = computed(() => [
  last_step.value === 0 ? '.discover-state' : '.person-card [data-interaction="voice.feed.play"]',
  '.profile-voice-intro [data-interaction="voice.feed.play"]',
  '[data-interaction="voice.card.primary"]',
  '.ice-questions',
  '.ice-modes',
  voice.value ? '.ice-record-card' : '.ice-reply-card',
  voice.value ? '[data-interaction="ibVoice.sendVoiceRequest.click.1"]' : '[data-interaction="ibText.continueText.click.1"]',
])
const scope = computed(() => props.step === 1 ? '.expanded-profile-page' : props.step >= 5 ? voice.value ? '.ice-voice-page' : '.ice-text-page' : props.step >= 3 ? '.ice-select-page' : '.discover-page')
const message = computed(() => [props.error, props.blockedReason].filter(Boolean).join(' '))
defineExpose({ remeasure: () => spotlight.value?.remeasure() })
</script>

<template>
  <SpotlightGuide ref="spotlight" kind="discover" interaction-prefix="discoverGuide" :open="open" :step="step" :busy="busy" :error="message" :steps="steps" :targets="targets" :scope-selector="scope" :next-disabled="nextDisabled" :interactive-target="(last_step > 0 && (step === 0 || step === 1)) || step === 3 || step === 4" :data-guide-user="targetUserId" @next="emit('next')" @back="emit('back')" @skip="emit('skip')" @relayout="emit('relayout', $event)" />
</template>
