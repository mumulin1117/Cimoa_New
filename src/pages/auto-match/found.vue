<script setup>
import {use_auto_match_page} from '@/composables/useAutoMatchPage.js'
import SecondaryPageFrame from '@/components/SecondaryPageFrame.vue'
import EventActionLoading from '@/components/EventActionLoading.vue'
import AutoMatchConfirmDialog from '@/components/AutoMatchConfirmDialog.vue'
import AutoMatchAcceptingConfirmDialog from '@/components/AutoMatchAcceptingConfirmDialog.vue'
import AutoMatchFoundLeaveConfirmDialog from '@/components/AutoMatchFoundLeaveConfirmDialog.vue'
import RequestAudioPlayer from '@/components/RequestAudioPlayer.vue'
import UserAvatar from '@/components/UserAvatar.vue'
import { computed, ref } from 'vue'
import CampusAlbum from '@/components/CampusAlbum.vue'
import { has_listened, listened_seconds, reveal_progress } from '@/utils/voiceListening.js'
const {store,frame,c,error,modal,query,busy,is_loading,loading_label,guard,action,reply_ready,motion_style}=use_auto_match_page('found')
const player = ref(null), seconds = ref(0)
const progress = computed(() => {
  const voice = c.value.voice_entry
  if (!voice) return 0
  if (has_listened(voice.user_id, voice.question_id, voice.audio_id, store)) return 1
  return reveal_progress(Math.max(seconds.value, listened_seconds(voice.user_id, voice.question_id, voice.audio_id, store)), voice.duration_ms)
})
function connect(event) {
  if (busy.value) return
  if (reply_ready.value) { action('connectAsk', event); return }
  if (progress.value === 1 && !c.value.my_voice_ready) { action('editVoice'); return }
  player.value?.play()
}
</script>
<template>
<SecondaryPageFrame ref="frame" class="auto-match-page auto-match-found" :scroll-locked="!!modal" :style="motion_style">
<template #header><view data-source-line="1707" class="am-1707-1"><view data-source-line="1708" class="am-1708-2" data-interaction="amFound.askLeaveMatch.click.1" @click="action('askLeaveMatch',$event)" role="button" tabindex="0" :aria-disabled="busy" @keydown.enter="action('askLeaveMatch',$event)" aria-label="Back"><svg data-source-line="1709" class="am-1709-3" viewBox="0 0 24 24" fill="none" stroke="var(--cimoa-icon-primary)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path data-source-line="1709" d="M15 5l-7 7 7 7"></path></svg></view><view data-source-line="1711" class="am-1711-5"><svg data-source-line="1712" class="am-1712-6" viewBox="0 0 26 18" fill="none" stroke-linecap="round"><path data-source-line="1712" d="M6 12 3 2" stroke="var(--cimoa-brand-cyan)" stroke-width="2.4"></path><path data-source-line="1712" d="M13 10V1" stroke="var(--cimoa-brand-connection-violet)" stroke-width="2.4"></path><path data-source-line="1712" d="M20 12l3-10" stroke="var(--cimoa-brand-pink)" stroke-width="2.4"></path></svg><view data-source-line="1713" class="am-1713-10">Match found</view></view><view data-source-line="1715" class="am-1715-11"><svg data-source-line="1716" class="am-1716-12" viewBox="0 0 24 24" fill="none" stroke="var(--cimoa-auto-match-match-deadline-ink)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle data-source-line="1716" cx="12" cy="12" r="9"></circle><path data-source-line="1716" d="M12 7v5l3.2 2"></path></svg><view data-source-line="1717" class="am-1717-15">{{ c.found_timer }}</view></view></view><FeedbackToast v-if="error" :message="error" @dismiss="error = String()" /></template>
<view v-if="guard" class="am-error" role="alert">{{ guard }}<view role="button" tabindex="0" data-interaction="amFound.returnHome.error.click.1" @click="action('returnHome')" @keydown.enter="action('returnHome')">Return Home</view></view>
<view v-else class="found-body">
  <view class="answer-card">
    <view class="person-line"><UserAvatar :src="c.candidate_avatar" :name="c.person_name" class="answer-avatar" /><view><text class="person-name">{{ c.am_name }}</text><text class="person-meta">{{ c.am_uni }} · {{ c.am_major }}</text></view></view>
    <template v-if="c.voice_entry"><text class="answer-question">{{ c.voice_question_text }}</text><RequestAudioPlayer ref="player" :key="c.voice_audio_id" feed :entry="c.voice_entry" :src="c.voice_audio_url" :duration="c.voice_duration_ms" @progress="seconds = $event.seconds" /></template>
    <text v-else>Couldn't load this introduction</text>
  </view>
  <CampusAlbum :user-id="c.candidate?.user_id" :name="c.person_name" :progress="progress" tall />
  <view class="why-match"><text class="why-title">Why you two</text><scroll-view scroll-x :show-scrollbar="false"><view class="shared-chips"><text v-for="name in c.shared_event_names" :key="name" class="shared-chip">Both going: {{ name }}</text><text v-for="item in c.shared_chips" :key="item.item_id" class="shared-chip">{{ item.emoji }} {{ item.label }}</text></view></scroll-view></view>
  <view class="found-connect" role="button" tabindex="0" :aria-disabled="busy" :style="{ opacity: 0.55 + 0.45 * progress }" data-interaction="amFound.connectAsk.click.1" @click="connect" @keydown.enter="connect">Connect</view>
  <view class="found-link" role="button" tabindex="0" :aria-disabled="busy" data-interaction="amFound.passMatch.click.1" @click="action('passMatch',$event)" @keydown.enter="action('passMatch',$event)">Pass</view>
  <view class="found-link" role="button" tabindex="0" :aria-disabled="busy" data-interaction="amFound.openLimitedProfile.click.2" @click="action('openLimitedProfile')" @keydown.enter="action('openLimitedProfile')">View profile</view>
</view>
<template #overlays><AutoMatchConfirmDialog :modal="modal" :context="c" :busy="busy" @action="action" /><AutoMatchAcceptingConfirmDialog :open="modal === 'accepting'" :context="c" :busy="busy" @action="action" /><AutoMatchFoundLeaveConfirmDialog :open="modal === 'found-leave'" :context="c" :busy="busy" @action="action" /><EventActionLoading :visible="is_loading" :label="loading_label" /></template>
</SecondaryPageFrame>
</template>
<style scoped>
.found-body { display: grid; gap: 24rpx; padding: 24rpx 32rpx 48rpx; color: var(--cimoa-text-primary); }
.answer-card { padding: 32rpx; border-radius: 32rpx; background: var(--cimoa-surface-card); }
.person-line { display: flex; align-items: center; gap: 24rpx; }
.person-line text { display: block; }
.answer-avatar { width: 112rpx; height: 112rpx; flex: none; border-radius: 50%; overflow: hidden; }
.person-name { font-weight: 700; font-size: 40rpx; line-height: 1.2; }
.person-meta { font-size: 28rpx; line-height: 1.4; }
.answer-question { display: block; margin-top: 24rpx; font-weight: 700; font-size: 36rpx; line-height: 1.2; }
.why-title { font-size: 28rpx; font-weight: 600; color: var(--cimoa-text-secondary); }
.shared-chips { display: flex; gap: 16rpx; padding-top: 16rpx; }
.shared-chip {
  display: flex;
  align-items: center;
  flex: none;
  height: 56rpx;
  padding: 0 24rpx;
  border-radius: 32rpx;
  font-size: 28rpx;
  font-weight: 500;
  background: var(--cimoa-surface-tinted);
}
.found-connect {
  display: grid;
  place-items: center;
  height: 100rpx;
  border-radius: 100rpx;
  font-size: 34rpx;
  font-weight: 600;
  background: var(--cimoa-gradient-primary);
  color: var(--cimoa-text-inverse);
  transition: opacity 600ms ease;
}
.found-link {
  display: grid;
  place-items: center;
  min-height: 88rpx;
  font-size: 28rpx;
  font-weight: 600;
  color: var(--cimoa-text-link);
}
.auto-match-page { -webkit-font-smoothing: antialiased; line-height: normal; }
.am-error {
  display: block;
  padding: 15.267rpx 38.167rpx;
  font-size: 28.625rpx;
  line-height: 1.4;
  color: var(--cimoa-status-danger);
  overflow-wrap: anywhere;
}
.am-footer { position: relative; }
.am-shared { display: flex; flex-wrap: wrap; gap: 19.083rpx; margin-top: 26.717rpx; }
.am-interest {
  display: flex;
  align-items: center;
  gap: 15.267rpx;
  height: 83.969rpx;
  padding: 0 30.534rpx;
  border-radius: 41.984rpx;
  font-size: 24rpx;
  font-weight: 400;
  line-height: 1.3;
}
.am-emoji { font-size: 36.259rpx; line-height: 1; flex: none; }
.am-1707-1 {
  height: 91.604rpx;
  display: flex;
  align-items: center;
  gap: 22.901rpx;
  z-index: 20;
  position: relative;
  margin: 7.634rpx 38.168rpx 22.901rpx;
}
.am-1708-2 {
  width: 87.787rpx;
  height: 87.787rpx;
  border-radius: 43.894rpx;
  background: var(--cimoa-surface-card);
  box-shadow: var(--cimoa-shadow-header);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex: none;
}
.am-1709-3 { width: 41.985rpx; flex: none; height: 41.985rpx; flex: none; }
.am-1711-5 { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 3.817rpx; }
.am-1712-6 { width: 49.619rpx; flex: none; height: 34.352rpx; flex: none; }
.am-1713-10 { font-size: 56rpx; font-weight: 800; letter-spacing: -0.01em; line-height: 1.15; }
.am-1715-11 {
  display: flex;
  align-items: center;
  gap: 13.359rpx;
  height: 72.52rpx;
  padding: 0 26.718rpx;
  border-radius: 36.26rpx;
  background: var(--cimoa-auto-match-match-deadline-pill);
  flex: none;
}
.am-1716-12 { width: 28.626rpx; flex: none; height: 28.626rpx; flex: none; }
.am-1717-15 { font-size: 28.625rpx; font-weight: 600; color: var(--cimoa-auto-match-match-deadline-ink); font-variant-numeric: tabular-nums; }
.am-1756-47 {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 26.718rpx;
  z-index: 20;
  padding: 0 38.168rpx 57.252rpx;
  flex: none;
}
.am-1757-48 { display: flex; gap: 22.901rpx; width: 100%; }
.am-1758-49 {
  flex: 1;
  height: 100rpx;
  border-radius: 57.252rpx;
  background: var(--cimoa-gradient-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-shadow: var(--cimoa-shadow-connection-action);
}
.am-1758-50 { font-size: 34rpx; font-weight: 600; color: var(--cimoa-text-inverse); }
.am-1759-51 {
  width: 114.504rpx;
  height: 114.504rpx;
  border-radius: 57.252rpx;
  background: var(--cimoa-surface-card);
  box-shadow: var(--cimoa-shadow-connection-secondary);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex: none;
}
.am-1759-52 { width: 49.619rpx; flex: none; height: 49.619rpx; flex: none; }
.am-1761-54 { font-size: 34rpx; font-weight: 600; color: var(--cimoa-text-link); cursor: pointer; }
@keyframes cRise {
  from { opacity: 0; transform: translateY(26.718rpx); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes cPulse {
  0%,100% { transform: scale(0.94); opacity: 0.16; }
  50% { transform: scale(1.04); opacity: 0.3; }
}
</style>
