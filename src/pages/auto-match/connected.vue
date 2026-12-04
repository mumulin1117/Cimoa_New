<script setup>
import {use_auto_match_page} from '@/composables/useAutoMatchPage.js'
import SecondaryPageFrame from '@/components/SecondaryPageFrame.vue'
import EventActionLoading from '@/components/EventActionLoading.vue'
import AutoMatchConfirmDialog from '@/components/AutoMatchConfirmDialog.vue'
import UserAvatar from '@/components/UserAvatar.vue'
import ProfilePhoto from '@/components/ProfilePhoto.vue'
const {frame,c,error,modal,query,busy,is_loading,loading_label,guard,action,motion_style}=use_auto_match_page('connected')
</script>
<template>
<SecondaryPageFrame ref="frame" class="auto-match-page auto-match-connected" :scroll-locked="!!modal" :style="motion_style">
<template #header><view data-source-line="1797" class="am-1797-1"><view data-source-line="1798" class="am-1798-2" data-interaction="amConnected.goBack.click.1" @click="action('goBack',$event)" role="button" tabindex="0" :aria-disabled="busy" @keydown.enter="action('goBack',$event)" aria-label="Back"><svg data-source-line="1799" class="am-1799-3" viewBox="0 0 24 24" fill="none" stroke="var(--cimoa-icon-primary)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path data-source-line="1799" d="M15 5l-7 7 7 7"></path></svg></view><view data-source-line="1801" class="am-1801-5"></view><view data-source-line="1801" class="am-1801-6">Meet someone new</view></view><FeedbackToast v-if="error" :message="error" @dismiss="error = String()" /></template>
<view v-if="guard" class="am-error" role="alert">{{ guard }}<view role="button" tabindex="0" data-interaction="amConnected.returnHome.error.click.1" @click="action('returnHome')" @keydown.enter="action('returnHome')">Return Home</view></view>
<template v-else><view data-source-line="1803" class="am-1803-7"><view data-source-line="1804" class="am-1804-8"><view data-source-line="1804" class="am-1804-9"><UserAvatar data-source-line="1805" :src="c.me_img" :name="c.me.user_name" class="am-1805-10" /><UserAvatar data-source-line="1806" :src="c.candidate_avatar" :name="c.person_name" class="am-1806-11" /></view></view><view data-source-line="1808" class="am-1808-12">You both connected</view><view data-source-line="1809" class="am-1809-13">{{ c.connected_copy }}</view><view data-source-line="1810" class="am-1810-14">Matched via Meet someone new</view></view></template>
<template #footer><template v-if="!guard"><view data-source-line="1812" class="am-footer am-1812-15"><view data-source-line="1813" class="am-1813-16" data-interaction="amConnected.startChat.click.1" @click="action('startChat',$event)" role="button" tabindex="0" :aria-disabled="busy" @keydown.enter="action('startChat',$event)"><view data-source-line="1813" class="am-1813-17">Start Chatting</view></view><view data-source-line="1814" class="am-1814-18" data-interaction="amConnected.viewProfile.click.1" @click="action('viewProfile',$event)" role="button" tabindex="0" :aria-disabled="busy" @keydown.enter="action('viewProfile',$event)"><view data-source-line="1814" class="am-1814-19">View Profile</view></view></view></template></template>
<template #overlays><AutoMatchConfirmDialog :modal="modal" :context="c" :busy="busy" @action="action" /><EventActionLoading :visible="is_loading" :label="loading_label" /></template>
</SecondaryPageFrame>
</template>
<style scoped>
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
.am-1797-1 {
  height: 91.604rpx;
  display: flex;
  align-items: center;
  gap: 22.901rpx;
  z-index: 20;
  position: relative;
  margin: 7.634rpx 38.168rpx 22.901rpx;
}
.am-1798-2 {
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
.am-1799-3 { width: 41.985rpx; flex: none; height: 41.985rpx; flex: none; }
.am-1801-5 { flex: 1; }
.am-1801-6 {
  position: absolute;
  left: 110.688rpx;
  right: 110.688rpx;
  top: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  line-height: 1.15;
  pointer-events: none;
  font-size: var(--app-navigation-title-size);
  font-weight: 800;
  letter-spacing: -0.01em;
}
.am-1803-7 {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 30.535rpx;
  margin-top: 118.321rpx;
  padding: 0 38.168rpx 45.802rpx;
}
.am-1804-8 { animation: cRise var(--match-connected-duration) ease both; }
.am-1804-9 { display: flex; align-items: center; justify-content: center; }
.am-1805-10 {
  width: 175.573rpx;
  height: 175.573rpx;
  border-radius: 87.787rpx;
  object-fit: cover;
  border: 4px solid var(--cimoa-surface-card);
  display: block;
  box-shadow: var(--cimoa-shadow-auto-match-58);
}
.am-1806-11 {
  width: 175.573rpx;
  height: 175.573rpx;
  border-radius: 87.787rpx;
  object-fit: cover;
  border: 4px solid var(--cimoa-surface-card);
  margin-left: -45.801rpx;
  display: block;
  box-shadow: var(--cimoa-shadow-auto-match-58);
}
.am-1808-12 { font-size: 56rpx; font-weight: 800; letter-spacing: -0.01em; text-align: center; line-height: 1.15; }
.am-1809-13 { font-size: 32.442rpx; color: var(--cimoa-text-secondary); text-align: center; max-width: 553.436rpx; text-wrap: pretty; }
.am-1810-14 { font-size: 26.717rpx; color: var(--cimoa-text-connection-muted); }
.am-1812-15 {
  display: flex;
  flex-direction: column;
  gap: 22.901rpx;
  z-index: 20;
  padding: 0 38.168rpx 64.886rpx;
  flex: none;
}
.am-1813-16 {
  height: 100rpx;
  border-radius: 57.252rpx;
  background: var(--cimoa-gradient-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-shadow: var(--cimoa-shadow-connection-action);
}
.am-1813-17 { font-size: 34rpx; font-weight: 600; color: var(--cimoa-text-inverse); }
.am-1814-18 {
  height: 106.871rpx;
  border-radius: 53.436rpx;
  background: var(--cimoa-surface-card);
  box-shadow: var(--cimoa-shadow-connection-secondary);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.am-1814-19 { font-size: 34rpx; font-weight: 600; color: var(--cimoa-text-title); }
@keyframes cRise {
  from { opacity: 0; transform: translateY(26.718rpx); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes cPulse {
  0%,100% { transform: scale(0.94); opacity: 0.16; }
  50% { transform: scale(1.04); opacity: 0.3; }
}
</style>
