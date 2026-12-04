<script setup>
import OnboardingSheet from './OnboardingSheet.vue'
import SourceIcon from './SourceIcon.vue'
defineProps({ open: Boolean, questions: Array, selected: Array, error: String })
const emit = defineEmits(['close', 'choose'])
</script>
<template>
  <OnboardingSheet class="ice-library" :open="open" label="Question library" close-interaction="sheetIceLibrary.closeSheet.click.1" @close="emit('close')">
    <template #header>
      <view class="library-header">
        <text class="event-dialog-title">Question library</text>
        <view class="library-close" role="button" tabindex="0" aria-label="Close" data-interaction="sheetIceLibrary.closeSheet.click.2"
          @click="emit('close')" @keydown.enter="emit('close')" @keydown.space.prevent="emit('close')">
          <SourceIcon name="close" />
        </view>
      </view>
    </template>
    <view class="library-list"><view v-for="question in questions" :key="question" class="library-question" :class="{ selected: selected.includes(question) }" role="button" tabindex="0" :aria-pressed="selected.includes(question)" data-interaction="sheetIceLibrary.q.pick.click.1" @click="emit('choose', question)" @keydown.enter="emit('choose', question)">{{ question }}</view></view>
    <text v-if="error" class="event-dialog-error" role="alert">{{ error }}</text>
  </OnboardingSheet>
</template>
<style scoped>
.ice-library :deep(.event-dialog-panel) { top: calc(var(--app-safe-top, 0px) + 125.954rpx); }
.ice-library :deep(.event-dialog-scroll .uni-scroll-view) { height: 100%; max-height: 100%; }
.library-header { flex: none; display: flex; align-items: center; justify-content: space-between; gap: 24rpx; margin-bottom: 30.534rpx; }
.library-close {
  display: grid;
  place-items: center;
  flex: none;
  width: 88rpx;
  height: 88rpx;
  border-radius: 50%;
  background: var(--cimoa-surface-tinted);
  color: var(--cimoa-text-title);
  cursor: pointer;
}
.library-close .source-icon { width: 38rpx; height: 38rpx; }
.library-list { display: flex; flex-direction: column; gap: 19.084rpx; }
.library-question {
  padding: 30.534rpx 34.351rpx;
  border-radius: 38.168rpx;
  background: var(--cimoa-surface-card);
  border: 3.817rpx solid var(--cimoa-surface-onboarding-border);
  box-shadow: var(--cimoa-shadow-auth-input);
  font-size: 31.489rpx;
  font-weight: 400;
  line-height: 1.4;
}
.library-question.selected { background: var(--cimoa-gradient-card-fill) padding-box, var(--cimoa-gradient-primary) border-box; border-color: var(--cimoa-surface-transparent); font-weight: 400; }
</style>
