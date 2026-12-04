<script setup>
import { ref } from 'vue'
import SecondaryPageFrame from '@/components/SecondaryPageFrame.vue'
import SourceIcon from '@/components/SourceIcon.vue'
import VoiceIntroEditor from '@/components/VoiceIntroEditor.vue'
import { use_app_store } from '@/stores/store.js'
const frame = ref(null)
const store = use_app_store()
</script>
<template>
  <SecondaryPageFrame ref="frame">
    <template #header><view class="voice-heading"><view class="back" role="button" tabindex="0" aria-label="Back" data-interaction="profile.introduction.back" @click="frame.navigate_back('/pages/profile/index')" @keydown.enter="frame.navigate_back('/pages/profile/index')"><SourceIcon name="back" /></view><text>Your introduction</text></view></template>
    <VoiceIntroEditor v-if="store.session.is_authenticated" />
    <text v-else role="alert">Sign in to manage your introduction.</text>
  </SecondaryPageFrame>
</template>
<style scoped>
:deep(.voice-editor) { margin: 0 32rpx; }
.voice-heading > text { font-size: var(--app-navigation-title-size); font-weight: 800; line-height: 1.15; }
.voice-heading { display: flex; align-items: center; gap: 24rpx; padding: 20rpx; font-weight: 600; }
.back {
  display: grid;
  place-items: center;
  width: 88rpx;
  height: 88rpx;
  padding: 24rpx;
  color: var(--cimoa-text-primary);
  background: var(--cimoa-surface-card);
  border-radius: 50%;
}
</style>
