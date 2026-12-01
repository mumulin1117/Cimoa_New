<script setup>
import { ref } from 'vue'
import SecondaryPageFrame from '@/components/SecondaryPageFrame.vue'
import VoiceIntroEditor from '@/components/VoiceIntroEditor.vue'
import { use_app_store } from '@/stores/store.js'
const frame = ref(null)
const store = use_app_store()
</script>
<template>
  <SecondaryPageFrame ref="frame">
    <template #header><view class="voice-heading"><button aria-label="Back" @click="frame.navigate_back('/pages/profile/index')">‹</button><text>My voice intro</text></view></template>
    <VoiceIntroEditor v-if="store.session.is_authenticated" />
    <text v-else role="alert">Sign in to manage your voice intro.</text>
  </SecondaryPageFrame>
</template>
<style scoped>
.voice-heading { display: flex; align-items: center; gap: 24rpx; padding: 20rpx; font-weight: 700; }
.voice-heading button { margin: 0; color: var(--cimoa-text-primary); background: var(--cimoa-surface-card); }
</style>
