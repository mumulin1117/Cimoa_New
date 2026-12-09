<script setup>
import { computed, onUnmounted, ref } from 'vue'
import { onHide, onLoad } from '@dcloudio/uni-app'
import { use_app_store } from '@/stores/store.js'
import { voice_feed } from '@/stores/voiceFeed.js'
import { can_reply, can_reply_to_profile } from '@/utils/voiceListening.js'
import { use_write_loading } from '@/composables/useWriteLoading.js'
import SecondaryPageFrame from '@/components/SecondaryPageFrame.vue'
import ConnectionPageHeader from '@/components/ConnectionPageHeader.vue'
import ConnectionRequestProfile from '@/components/ConnectionRequestProfile.vue'
import RequestAudioPlayer from '@/components/RequestAudioPlayer.vue'
import SourceIcon from '@/components/SourceIcon.vue'
import SafetyActionsMiniSheet from '@/components/SafetyActionsMiniSheet.vue'
import EventConfirmDialog from '@/components/EventConfirmDialog.vue'
import ProfilePhoto from '@/components/ProfilePhoto.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import EventActionLoading from '@/components/EventActionLoading.vue'

const store = use_app_store(), frame = ref(null), request_id = ref(''), match_id = ref(''), error = ref(''), decision = ref(''), navigating = ref(false)
const incoming_player = ref(null)
const listen_notice = ref('')
const sheet = ref(''), pending_action = ref('')
const gallery_index = ref(0)
const { is_loading, run_with_loading, cancel_loading } = use_write_loading()
onLoad(options => { request_id.value = String(options?.request_id || ''); match_id.value = String(options?.match_id || '') })
const request = computed(() => match_id.value ? store.match_invitation(match_id.value) : store.request_detail(request_id.value)), person = computed(() => request.value?.other)
const incoming_voice = computed(() => {
  if (request.value?.kind === 'match') return voice_feed(store.data, store.clock_ms, { invitation_id: match_id.value })[0]
  const media = request.value?.audio
  if (!media) return null
  return { user_id: request.value.sender_id, question_id: request.value.question_id, audio_id: media.media_id,
    audio_url: media.media_url, duration_ms: media.duration_ms, question_text: request.value.question }
})
const accept_ready = computed(() => {
  if (request.value?.kind === 'text') return true
  if (request.value?.kind === 'match') return can_reply_to_profile(person.value?.user_id, store)
  const voice = incoming_voice.value
  return voice && can_reply(voice.user_id, voice.question_id, voice.audio_id, store)
})
const photos = computed(() => person.value ? store.photos_for_user(person.value.user_id) : []), gallery_photo = computed(() => photos.value[gallery_index.value] || null)
const open_gallery = index => { if (!is_loading.value && !navigating.value) { gallery_index.value = index; sheet.value = 'gallery' } }
const access_error = computed(() => !store.session.is_authenticated ? 'Your session has expired. Please sign in again.' : !!request_id.value === !!match_id.value || !request.value || request.value.recipient_id !== store.session.current_user_id ? 'This request is unavailable.' : request.value.status !== 'pending' ? 'This request has already been handled.' : '')
const back = async () => { if (is_loading.value || navigating.value || sheet.value || decision.value) return; try { await frame.value.navigate_back('/pages/home/index') } catch (cause) { error.value = cause.message } }
const resolve = async () => {
  if (!decision.value || is_loading.value || access_error.value || (decision.value === 'accept' && !accept_ready.value)) return
  error.value = ''
  const next = decision.value; decision.value = ''; pending_action.value = next
  const operation_id = `request:${request_id.value}:${next}`
  const result = await run_with_loading(() => match_id.value ? store.respond_to_match(match_id.value, next === 'accept' ? 'accepted' : 'declined') : next === 'accept' ? store.accept_request(request_id.value, operation_id) : store.decline_request(request_id.value, operation_id))
  if (result.reason === 'cancelled') return
  if (!result.success) { error.value = result.message; return }
  navigating.value = true
  try {
    if (next === 'decline') await frame.value.navigate_relaunch('/pages/home/index')
    else await frame.value.navigate_replace(`/pages/connections/accepted?${match_id.value ? `match_id=${encodeURIComponent(match_id.value)}` : `request_id=${encodeURIComponent(request_id.value)}`}`)
  } catch (cause) { error.value = cause.message } finally { navigating.value = false }
}
const return_home = async () => { if (is_loading.value || navigating.value || sheet.value) return; try { await frame.value.navigate_relaunch('/pages/home/index') } catch (cause) { error.value = cause.message } }
const choose = value => {
  if (is_loading.value || navigating.value || access_error.value) return
  listen_notice.value = ''
  if (value === 'accept' && !accept_ready.value) {
    if (!incoming_voice.value) {
      error.value = 'This voice recording is unavailable. Please try again.'
      return
    }
    if (!store.my_voice_intro) {
      error.value = 'Add your introduction in Profile to accept this invitation.'
      return
    }
    error.value = ''
    listen_notice.value = 'Take a moment to listen, then tap Accept again.'
    incoming_player.value?.play()
    return
  }
  error.value = ''
  sheet.value = ''
  decision.value = value
}
const report = async () => { if (is_loading.value || !person.value) return; sheet.value = ''; try { await frame.value.navigate_forward(`/pages/safety/report-user?target_user_id=${encodeURIComponent(person.value.user_id)}&context_id=${encodeURIComponent(request_id.value || match_id.value)}`) } catch (cause) { error.value = cause.message } }
const block = async () => {
  if (is_loading.value || !person.value) return
  pending_action.value = 'block'; const id = person.value.user_id
  const result = await run_with_loading(() => store.block_user(id))
  if (result.reason === 'cancelled') return
  if (!result.success) { error.value = result.message; return }
  sheet.value = ''; await return_home()
}
onHide(() => { decision.value = ''; sheet.value = ''; navigating.value = false; cancel_loading() }); onUnmounted(cancel_loading)
</script>

<template>
  <SecondaryPageFrame ref="frame" class="connection-received-page" :scroll-locked="!!decision || !!sheet || is_loading">
    <template #header><ConnectionPageHeader compact interaction="reqReceived.goBack.click.1" :busy="is_loading || navigating" @back="back"><text class="received-name">{{ person ? `${person.user_name}${person.age === null ? '' : `, ${person.age}`}` : 'Introduction' }}</text><view v-if="person?.verified" class="received-verified"><SourceIcon name="verified" :stroke-width="2.6" /></view><template #right><view v-if="person && !access_error" class="received-more" role="button" tabindex="0" aria-label="Request actions" :aria-disabled="is_loading" data-interaction="reqReceived.openReqMenu.click.1" @click="!is_loading && (sheet = 'safety')" @keydown.enter="!is_loading && (sheet = 'safety')"><view><SourceIcon name="more" /></view></view></template></ConnectionPageHeader></template>
    <view v-if="access_error" class="connection-unavailable" role="alert">{{ access_error }}</view><ConnectionRequestProfile v-else :user-id="person.user_id" @gallery="open_gallery" />
    <template #footer>
      <view v-if="!access_error" class="received-footer">
        <view class="received-fade" />
        <view class="received-answer-card"><scroll-view scroll-y class="received-answer-scroll"><text class="received-question">{{ incoming_voice?.question_text || (request.kind === 'match' ? 'Meet someone new' : request.question) }}</text><text v-if="request.kind === 'text'" class="connection-answer" data-i18n="verbatim">{{ request.text }}</text><RequestAudioPlayer ref="incoming_player" v-else-if="incoming_voice" :feed="request.kind === 'match'" :entry="incoming_voice" :src="incoming_voice.audio_url" :duration="incoming_voice.duration_ms" /><text v-else class="connection-answer" role="alert">This voice recording is unavailable. Please try again.</text></scroll-view></view>
        <view class="received-actions"><view class="connection-secondary" role="button" tabindex="0" :aria-disabled="is_loading || navigating" data-interaction="reqReceived.notNow.click.1" @click="choose('decline')" @keydown.enter="choose('decline')">Decline</view><view class="connection-primary" role="button" tabindex="0" :aria-disabled="is_loading || navigating" data-interaction="reqReceived.accept.click.1" @click="choose('accept')" @keydown.enter="choose('accept')">Accept</view></view>
      </view>
      <FeedbackToast v-if="error && !sheet" :message="error" @dismiss="error = String()" />
      <FeedbackToast v-else-if="listen_notice && !sheet" :message="listen_notice" tone="info" @dismiss="listen_notice = String()" />
    </template>
    <template #overlays>
      <SafetyActionsMiniSheet :open="['safety','block'].includes(sheet)" :mode="sheet === 'block' ? 'block' : 'menu'" :user-name="person?.user_name" :busy="is_loading" :error="error" @close="!is_loading && (sheet = '')" @report="report" @open-block="sheet = 'block'" @confirm-block="block"><template #actions><view class="received-decline" role="button" tabindex="0" data-interaction="reqReceived.openDecline.click.1" @click="choose('decline')" @keydown.enter="choose('decline')">Decline introduction</view></template></SafetyActionsMiniSheet>
      <EventConfirmDialog :open="sheet === 'gallery'" :label="`${person?.user_name || 'Profile'} photo gallery`" close-interaction="reqReceived.gallery.close.click.1" style="--event-dialog-bottom: var(--app-safe-bottom);" @close="sheet = ''"><text class="event-dialog-title">Photo {{ gallery_index + 1 }} of {{ photos.length }}</text><view class="received-gallery"><ProfilePhoto :src="gallery_photo?.media_url || ''" :name="person?.user_name || 'Profile'" :position="gallery_photo?.focal_point || '50% 22%'" /></view><view class="event-dialog-secondary" role="button" tabindex="0" data-interaction="reqReceived.gallery.close.click.2" @click="sheet = ''" @keydown.enter="sheet = ''">Close</view></EventConfirmDialog>
      <ConfirmDialog :visible="decision === 'accept'" title="Accept this introduction?" :message="`You and ${person?.user_name || 'this student'} will be connected and chat will be available.`" confirm-label="Accept" @cancel="decision = ''" @confirm="resolve" />
      <ConfirmDialog :visible="decision === 'decline'" title="Decline this invitation?" message="No reason is shared, and no connection will be created." confirm-label="Decline" danger @cancel="decision = ''" @confirm="resolve" />
      <EventActionLoading :visible="is_loading" :label="pending_action === 'accept' ? 'Creating your connection…' : pending_action === 'block' ? 'Blocking account…' : 'Closing the request…'" />
    </template>
  </SecondaryPageFrame>
</template>
<style scoped>
@import './connections.css';
.received-name {
  overflow: hidden;
  font-size: var(--app-navigation-title-size);
  font-weight: 700;
  letter-spacing: -0.01em;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.received-verified { flex: none; width: 38.168rpx; height: 38.168rpx; }
.received-more {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 87.786rpx;
  height: 87.786rpx;
  border-radius: 50%;
  background: var(--cimoa-surface-card);
  box-shadow: var(--cimoa-shadow-header);
  cursor: pointer;
}
.received-more > view { width: 38.168rpx; height: 38.168rpx; }
.received-gallery { position: relative; height: 687.023rpx; margin-top: 30.534rpx; overflow: hidden; border-radius: 38.168rpx; }
.received-footer {
  position: relative;
  display: flex;
  flex: none;
  flex-direction: column;
  gap: 30.534rpx;
  padding: 0 38.168rpx 64.885rpx;
}
.received-fade {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 0;
  height: 572.519rpx;
  background: var(--cimoa-gradient-connection-footer);
  pointer-events: none;
}
.received-answer-card {
  position: relative;
  z-index: 1;
  padding: 30.534rpx 34.351rpx;
  border-radius: 32rpx;
  background: var(--cimoa-surface-card);
  box-shadow: var(--cimoa-shadow-connection-answer);
}
.received-answer-scroll { max-height: 30vh; }
.received-question { display: block; font-size: 31.489rpx; font-weight: 400; letter-spacing: -.015em; overflow-wrap: anywhere; }
.received-actions { position: relative; z-index: 1; display: flex; gap: 22.901rpx; }
.received-actions > view {
  flex: 1;
  min-width: 0;
  min-height: 110.687rpx;
  border-radius: 55.344rpx;
  font-size: 34rpx;
  font-weight: 600;
}
.received-error { position: relative; z-index: 1; color: var(--cimoa-status-danger); font-size: 27.672rpx; line-height: 1.4; }
.received-decline {
  display: flex;
  align-items: center;
  min-height: 106.87rpx;
  padding: 0 30.534rpx;
  color: var(--cimoa-text-settings-danger);
  font-size: 34rpx;
  font-weight: 600;
  cursor: pointer;
}
</style>
