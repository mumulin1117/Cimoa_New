<script setup>
import { computed, ref, watch, onUnmounted } from 'vue'
import { onHide, onLoad, onShow } from '@dcloudio/uni-app'
import { use_app_store, make_operation_id } from '@/stores/store.js'
import { use_write_loading } from '@/composables/useWriteLoading.js'
import { use_account_scope } from '@/composables/useAccountScope.js'
import { use_event_media } from '@/composables/useEventMedia.js'
import { use_visual_viewport } from '@/composables/useEventViewport.js'
import { use_chat_scroll } from '@/composables/useChatScroll.js'
import { use_avatar_relay } from '@/composables/useAvatarRelay.js'
import SecondaryPageFrame from '@/components/SecondaryPageFrame.vue'
import SourceIcon from '@/components/SourceIcon.vue'
import UserAvatar from '@/components/UserAvatar.vue'
import ProfilePhoto from '@/components/ProfilePhoto.vue'
import EventAudio from '@/components/EventAudio.vue'
import EventConfirmDialog from '@/components/EventConfirmDialog.vue'
import EventActionLoading from '@/components/EventActionLoading.vue'
import SafetyActionsSheet from '@/components/SafetyActionsSheet.vue'
import ConnectionIcon from '@/components/ConnectionIcon.vue'
import ChatImageConfirmDialog from '@/components/ChatImageConfirmDialog.vue'
import ChatActionLoading from '@/components/ChatActionLoading.vue'
import ChatVoiceConfirmDialog from '@/components/ChatVoiceConfirmDialog.vue'

const store = use_app_store()
const { height: viewport_height, keyboard_open } = use_visual_viewport()
const frame = ref(null)
const conversation_id = ref('')
const draft = ref('')
const sheet = ref('')
const error = ref('')
const active = ref(true)
const was_available = ref(false)
const photo_id = ref('')
const request_kind = ref('')
const { is_loading, run_with_loading, cancel_loading } = use_write_loading()
const { is_loading: is_reading, run_with_loading: read_with_loading, cancel_loading: cancel_read } = use_write_loading()
const sending = computed(() => is_loading.value && request_kind.value === 'send')
const { draft: media, recording, busy: media_busy, processing: media_processing, seconds, clear: clear_media, photo, start: start_recording, stop: stop_recording } = use_event_media(error)
const account_scope = use_account_scope(store, () => { cancel_loading(); cancel_read(); clear_media(); draft.value = ''; sheet.value = ''; photo_id.value = '' })

const conversation = computed(() => account_scope.is_current() ? store.direct_conversation(conversation_id.value) : null)
const participant = computed(() => conversation.value?.participant || null)
const chat_avatar = ref(null)
const participant_first_name = computed(() => participant.value?.user_name?.trim().split(/\s+/)[0] || 'student')
const muted = computed(() => participant.value ? store.is_direct_muted(participant.value.user_id) : false)
const access_error = computed(() => store.hydration_status !== 'ready'
  ? 'Your data is unavailable. Please return and retry.'
  : !store.session.is_authenticated || !account_scope.is_current()
    ? 'Your session has expired. Please sign in again.'
    : !conversation.value
      ? 'This conversation is unavailable. It may have ended or the account may be blocked.'
      : '')
const locked = computed(() => !!sheet.value || is_loading.value || media_busy.value)
const avatar_transition = use_avatar_relay({
  element: chat_avatar,
  identity: () => ({ user_id: participant.value?.user_id, conversation_id: conversation_id.value, avatar_src: participant.value?.avatar_url, auth_context: store.auth_context }),
  available: () => active.value && account_scope.is_current() && !!participant.value && !access_error.value,
})
const photo_src = computed(() => conversation.value?.messages.find(row => row.message_id === photo_id.value && row.kind === 'image')?.media?.media_url || '')
watch(access_error, value => { if (value) { if (!(sheet.value === 'block' && is_loading.value)) cancel_loading(); cancel_read(); clear_media(); sheet.value = ''; photo_id.value = '' } })

onLoad(options => {
  conversation_id.value = String(options?.conversation_id || '')
  was_available.value = !!store.direct_conversation(conversation_id.value)
})
const leave = () => { active.value = false; sheet.value = ''; cancel_loading(); cancel_read(); clear_media() }
onHide(leave)
onUnmounted(leave)

const { scroll_target, on_scroll, follow_last: scroll_last } = use_chat_scroll({ frame, last_id: () => conversation.value?.messages.at(-1)?.message_id, target_id: () => `chat-tail-${conversation_id.value}`, available: () => active.value && !access_error.value, viewport_height })
onShow(async () => {
  active.value = true
  error.value = ''
  if (!account_scope.is_current()) return
  if (was_available.value && store.hydration_status === 'ready' && !conversation.value) {
    try { await frame.value.navigate_back('/pages/home/index') } catch (cause) { error.value = cause.message }
    return
  }
  const row = store.current_conversations.find(item => item.conversation_id === conversation_id.value)
  if (row?.unread_count) {
    const result = await read_with_loading(scope => account_scope.is_current() && scope.is_current() ? store.mark_read(conversation_id.value) : { success: false, reason: 'cancelled' })
    if (active.value && !result.success && result.reason !== 'cancelled') error.value = result.message
  }
  scroll_last()
})

const close_sheet = () => { if (!is_loading.value) { sheet.value = ''; error.value = ''; clear_media() } }
const back = async () => { if (locked.value) return; avatar_transition.prepare_back(); try { await frame.value.navigate_back('/pages/home/index') } catch (cause) { avatar_transition.cancel(); error.value = cause.message } }
const open_profile = async () => {
  if (is_loading.value || media_busy.value || access_error.value) return
  sheet.value = ''
  try { await frame.value.navigate_forward(`/pages/discover/profile?user_id=${encodeURIComponent(participant.value.user_id)}&origin_conversation_id=${encodeURIComponent(conversation_id.value)}`) } catch (cause) { error.value = cause.message }
}
const start_call = async () => {
  if (locked.value || access_error.value) return
  if (conversation.value.call_blocker) { error.value = conversation.value.call_blocker; return }
  error.value = ''
  request_kind.value = 'call'
  const result = await run_with_loading(() => store.start_waiting_call(conversation_id.value, make_operation_id()))
  if (!active.value || result.reason === 'cancelled') return
  if (!result.success) { error.value = result.message; return }
  try { await frame.value.navigate_forward(`/pages/messages/call/waiting?conversation_id=${encodeURIComponent(conversation_id.value)}&call_id=${encodeURIComponent(result.data)}`) } catch (cause) { error.value = cause.message }
}
const open_report = async () => {
  if (is_loading.value || access_error.value) return
  sheet.value = ''
  try { await frame.value.navigate_forward(`/pages/safety/report-user?target_user_id=${encodeURIComponent(participant.value.user_id)}&context_id=${encodeURIComponent(conversation_id.value)}`) } catch (cause) { error.value = cause.message }
}
const toggle_mute = async () => {
  if (is_loading.value || access_error.value) return
  error.value = ''
  request_kind.value = 'mute'
  const result = await run_with_loading(() => store.set_direct_muted(participant.value.user_id, !muted.value))
  if (!active.value || result.reason === 'cancelled') return
  if (!result.success) error.value = result.message
}
const confirm_block = async () => {
  if (is_loading.value || access_error.value) return
  error.value = ''
  request_kind.value = 'block'
  const result = await run_with_loading(() => store.block_user(participant.value.user_id))
  if (!active.value || result.reason === 'cancelled') return
  if (!result.success) { error.value = result.message; return }
  sheet.value = ''
  try { await frame.value.navigate_back('/pages/home/index') } catch (cause) { error.value = cause.message }
}
const send = async (with_media = false) => {
  if (is_loading.value || media_busy.value || access_error.value || (sheet.value && !['media', 'voice'].includes(sheet.value))) return
  const payload = with_media ? media.value : null
  const body = with_media ? '' : draft.value
  error.value = store.direct_message_error(conversation_id.value, body, payload)
  if (error.value) return
  request_kind.value = 'send'
  const result = await run_with_loading(scope => store.send_direct_message(conversation_id.value, body, payload, make_operation_id('direct_send'), scope))
  if (!active.value || result.reason === 'cancelled') return
  if (!result.success) { error.value = result.message; return }
  if (with_media) { sheet.value = ''; clear_media() } else draft.value = ''
  await scroll_last(true)
}
const pick_photo = async () => {
  if (locked.value || access_error.value) return
  if (await photo()) sheet.value = 'media'
}
const open_voice = () => { if (!locked.value && !access_error.value) { error.value = ''; clear_media(); sheet.value = 'voice' } }
</script>

<template>
  <SecondaryPageFrame ref="frame" class="direct-chat-page" :class="{ 'direct-chat-page--keyboard': keyboard_open }" :style="{ height: viewport_height, '--app-safe-bottom': keyboard_open ? '0px' : undefined }" :scroll-locked="!!sheet" :scroll-into-view="scroll_target" @scroll="on_scroll" @resize="scroll_last()">
    <template #header>
      <view class="chat-header">
        <view class="chat-round" role="button" tabindex="0" aria-label="Back" data-interaction="chat.goBack.click.1" @click="back" @keydown.enter="back"><view class="chat-icon"><SourceIcon name="back" /></view></view>
        <template v-if="participant">
          <view class="chat-person" role="button" tabindex="0" :aria-label="`View ${participant.user_name} profile`" data-interaction="chat.viewProfile.click.1" @click="open_profile" @keydown.enter="open_profile">
            <view ref="chat_avatar" class="chat-avatar"><UserAvatar :src="participant.avatar_url" :name="participant.user_name" /><view class="chat-online-dot" /></view>
            <view class="chat-heading"><text>{{ participant_first_name }}</text><view class="chat-connection-status"><view class="chat-status-dot" /><text>Connected{{ muted ? ' · Muted' : '' }}</text></view></view>
          </view>
          <view class="chat-round chat-call" role="button" tabindex="0" aria-label="Start video call" :aria-disabled="locked || !conversation.can_call" :aria-busy="is_loading && request_kind === 'call'" data-interaction="chat.startCall.click.1" @click="start_call" @keydown.enter="start_call"><ChatActionLoading :visible="is_loading && request_kind === 'call'" label="Starting call" /><view v-show="!is_loading || request_kind !== 'call'" class="chat-icon"><ConnectionIcon name="video" /></view></view>
          <view class="chat-round" role="button" tabindex="0" aria-label="Safety actions" data-interaction="chat.openSafety.click.1" @click="!locked && (sheet = 'safety'); error = ''" @keydown.enter="!locked && (sheet = 'safety'); error = ''"><view class="chat-icon"><ConnectionIcon name="more" /></view></view>
        </template>
      </view>
    </template>

    <view v-if="access_error" class="chat-state" role="alert">{{ access_error }}</view>
    <view v-else class="chat-messages">
      <ChatActionLoading class="chat-read-progress" :visible="is_reading" label="Updating read status" />
      <view v-if="!conversation.messages.length" class="chat-state" role="status">No messages yet. Start the conversation when you’re ready.</view>
      <template v-for="(message,index) in conversation.messages" :key="message.message_id">
      <text v-if="!index || message.day_label !== conversation.messages[index - 1].day_label" class="chat-day">{{ message.day_label }}, {{ message.time_label }}</text>
      <view :id="message.message_id" class="chat-message" :class="{ 'chat-message--mine': message.mine }">
        <view v-if="!message.mine" class="chat-message-avatar"><UserAvatar :src="participant.avatar_url" :name="participant.user_name" /></view>
        <view class="chat-message-main">
          <view class="chat-bubble">
            <text v-if="message.kind === 'text'" data-i18n="verbatim">{{ message.body }}</text>
            <view v-else-if="message.kind === 'image'" class="chat-image" role="button" tabindex="0" aria-label="View shared photo" data-interaction="chat.image.open.click.1" @click="!locked && (photo_id = message.message_id, sheet = 'image')" @keydown.enter="!locked && (photo_id = message.message_id, sheet = 'image')"><ProfilePhoto :src="message.media?.media_url || ''" name="Shared photo" portrait @ready="message.message_id === conversation.messages.at(-1)?.message_id && scroll_last()" /></view>
            <EventAudio v-else :src="message.media?.media_url || ''" :duration="message.media?.duration_ms" :disabled="sheet === 'voice'" interaction="chat.media.play.click.1" />
          </view>
        </view>
      </view>
      </template>
      <view :id="`chat-tail-${conversation_id}`" class="chat-tail" aria-hidden="true" />
    </view>

    <template #footer>
      <FeedbackToast v-if="error && !sheet" :message="error" @dismiss="error = String()" />
      <view v-if="!access_error" class="chat-composer">
        <view class="chat-round chat-photo-button" role="button" tabindex="0" aria-label="Send photo" :aria-disabled="locked" data-interaction="chat.sendPhoto.click.1" @click="pick_photo" @keydown.enter="pick_photo"><view class="chat-icon"><ConnectionIcon name="photo" /></view></view>
        <view class="chat-input"><input v-model="draft" :disabled="locked" :maxlength="2000" :placeholder="`Message ${participant_first_name}`" aria-label="Message" data-interaction="chat.onDraft.change.1" @confirm="send(false)" /><view class="chat-mic" role="button" tabindex="0" aria-label="Record voice message" :aria-disabled="locked" data-interaction="chat.sendVoiceMsg.click.1" @click="open_voice" @keydown.enter="open_voice"><view><ConnectionIcon name="mic" /></view></view></view>
        <view class="chat-send" role="button" tabindex="0" aria-label="Send message" :aria-disabled="locked || !draft.trim()" :aria-busy="sending" data-interaction="chat.send.click.1" @click="send(false)" @keydown.enter="send(false)"><ChatActionLoading :visible="sending && !sheet" label="Sending message" /><view v-show="!sending || !!sheet" class="chat-icon"><ConnectionIcon name="send" /></view></view>
      </view>
    </template>

    <template #overlays>
      <ChatImageConfirmDialog :open="sheet === 'image' && !!photo_src" :src="photo_src" @close="close_sheet" />
      <SafetyActionsSheet :open="['safety', 'block'].includes(sheet)" :mode="sheet === 'block' ? 'block' : 'menu'" :user-name="participant?.user_name" :muted="muted" :busy="is_loading" :error="error" @close="close_sheet" @view-profile="open_profile" @toggle-mute="toggle_mute" @report="open_report" @open-block="sheet = 'block'; error = ''" @confirm-block="confirm_block" />
      <ChatVoiceConfirmDialog :open="sheet === 'voice'" :participant="participant" :recording="recording" :busy="media_busy" :processing="media_processing" :sending="sending" :seconds="seconds" :media="media" :error="error" @close="close_sheet" @record="recording ? stop_recording() : start_recording()" @send="send(true)" />
      <EventConfirmDialog :open="sheet === 'media'" :busy="is_loading" label="Send photo?" close-interaction="chat.media.close.click.1" style="--event-dialog-bottom: var(--app-safe-bottom);" @close="close_sheet">
        <text class="event-dialog-title">Send photo?</text>
        <view v-if="media?.kind === 'image'" class="chat-media-preview"><ProfilePhoto :src="media.url" name="Photo preview" portrait /></view>
        <text v-if="error" class="event-dialog-error" role="alert">{{ error }}</text>
        <view v-if="media" class="event-dialog-primary chat-media-send" role="button" tabindex="0" :aria-disabled="is_loading || media_busy" :aria-busy="sending" data-interaction="chat.media.send.click.1" @click="send(true)" @keydown.enter="send(true)"><ChatActionLoading :visible="sending" :label="media.kind === 'image' ? 'Sending photo' : 'Sending voice message'" /><text>Send {{ media.kind === 'image' ? 'photo' : 'voice message' }}</text></view>
        <view class="event-dialog-secondary" role="button" tabindex="0" :aria-disabled="is_loading" data-interaction="chat.media.close.click.2" @click="close_sheet" @keydown.enter="close_sheet">Cancel</view>
      </EventConfirmDialog>
      <EventActionLoading :visible="is_loading && ['block', 'mute'].includes(request_kind)" :label="request_kind === 'block' ? 'Blocking account…' : 'Updating notification preferences…'" />
    </template>
  </SecondaryPageFrame>
</template>

<style scoped>
.direct-chat-page { background: var(--cimoa-page-gradient); }
.chat-tail { height: 1.908rpx; }
.chat-header {
  display: flex;
  flex: none;
  align-items: center;
  gap: 22.901rpx;
  height: 122.137rpx;
  margin: 3.817rpx 34.351rpx 22.901rpx;
}
.chat-round {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 99.237rpx;
  height: 99.237rpx;
  border-radius: 50%;
  background: var(--cimoa-surface-card);
  box-shadow: var(--cimoa-shadow-header);
  color: var(--cimoa-text-title);
  cursor: pointer;
}
.chat-icon { width: 41.985rpx; height: 41.985rpx; }
.chat-person {
  display: flex;
  align-items: center;
  flex: 1;
  min-width: 0;
  gap: 22.901rpx;
  cursor: pointer;
}
.chat-avatar {
  position: relative;
  flex: none;
  width: 110.687rpx;
  height: 110.687rpx;
  margin-left: 7.634rpx;
  border: 5.725rpx solid var(--cimoa-surface-card);
  border-radius: 50%;
  box-shadow: var(--cimoa-shadow-connection-chat-avatar);
}
.chat-online-dot {
  position: absolute;
  right: -7.634rpx;
  bottom: -3.817rpx;
  width: 28.626rpx;
  height: 28.626rpx;
  border: 4.771rpx solid var(--cimoa-surface-card);
  border-radius: 50%;
  background: var(--cimoa-status-connection-indicator);
}
.chat-heading { flex: 1; min-width: 0; }
.chat-heading > text:first-child {
  display: block;
  overflow: hidden;
  color: var(--cimoa-text-title);
  font-size: 40rpx;
  font-weight: 600;
  letter-spacing: -0.01em;
  text-overflow: ellipsis;
  white-space: nowrap;
  line-height: 1.2;
}
.chat-connection-status {
  display: flex;
  align-items: center;
  gap: 11.45rpx;
  margin-top: 1.908rpx;
  color: var(--cimoa-text-secondary);
  font-size: 24rpx;
  line-height: 1.3;
}
.chat-status-dot { width: 17.176rpx; height: 17.176rpx; border-radius: 50%; background: var(--cimoa-status-connection-indicator); }
.chat-call .chat-icon { width: 64.885rpx; height: 64.885rpx; }
.chat-messages { position: relative; display: flex; flex-direction: column; gap: 34.351rpx; padding: 30.534rpx 34.351rpx; }
.chat-read-progress { position: absolute; top: 7.634rpx; right: 34.351rpx; --chat-loading-size: 24.809rpx; color: var(--cimoa-text-secondary); }
.chat-media-send { display: flex; align-items: center; justify-content: center; gap: 15.267rpx; }
.chat-day { color: var(--cimoa-text-connection-muted); font-size: 27.672rpx; text-align: center; }
.chat-message { display: flex; align-items: center; gap: 19.084rpx; justify-content: flex-start; }
.chat-message--mine { justify-content: flex-end; }
.chat-message-avatar {
  flex: none;
  width: 80.153rpx;
  height: 80.153rpx;
  border: 3.817rpx solid var(--cimoa-surface-card);
  border-radius: 50%;
  box-shadow: var(--cimoa-shadow-connection-chat-person);
}
.chat-message-main { display: flex; flex-direction: column; align-items: flex-start; max-width: min(480.916rpx, calc(100% - 99.237rpx)); }
.chat-message--mine .chat-message-main { align-items: flex-end; max-width: min(480.916rpx, 100%); }
.chat-bubble {
  max-width: 100%;
  padding: 26.718rpx 34.351rpx;
  border-radius: 32rpx;
  background: var(--cimoa-surface-card);
  box-shadow: var(--cimoa-shadow-connection-chat-received);
  color: var(--cimoa-text-title);
  font-size: 34.351rpx;
  font-weight: 400;
  line-height: 1.35;
  text-wrap: pretty;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
.chat-message--mine .chat-bubble { color: var(--cimoa-text-inverse); background: var(--cimoa-gradient-chat-message); box-shadow: var(--cimoa-shadow-connection-chat-mine); }
.chat-image { position: relative; width: 343.511rpx; height: 343.511rpx; overflow: hidden; border-radius: 30.534rpx; }
.chat-state {
  margin: 45.802rpx 38.168rpx;
  padding: 45.802rpx;
  border-radius: 32rpx;
  color: var(--cimoa-text-secondary);
  background: var(--cimoa-surface-empty);
  font-size: 30.534rpx;
  line-height: 1.5;
}
.chat-error { display: block; padding: 15.267rpx 34.351rpx 0; color: var(--cimoa-status-danger); font-size: 26.718rpx; overflow-wrap: anywhere; }
.chat-composer {
  display: flex;
  flex: none;
  align-items: center;
  gap: 19.084rpx;
  height: 106.87rpx;
  margin: 0 30.534rpx 64.885rpx;
}
.chat-photo-button { width: 103.053rpx; height: 103.053rpx; }
.chat-composer .chat-icon { width: 45.802rpx; height: 45.802rpx; }
.chat-input {
  display: flex;
  align-items: center;
  flex: 1;
  min-width: 0;
  gap: 15.267rpx;
  height: 103.053rpx;
  padding: 0 19.084rpx 0 38.168rpx;
  border-radius: 51.527rpx;
  background: var(--cimoa-surface-card);
  box-shadow: var(--cimoa-shadow-connection-chat-input);
}
.chat-input input { flex: 1; min-width: 0; color: var(--cimoa-text-title); font-size: 32.443rpx; }
.chat-input :deep(.uni-input-placeholder) { left: 3.817rpx; color: var(--cimoa-text-chat-placeholder); font-size: 32.443rpx; font-weight: 400; }
.chat-input :deep(.uni-input-input) { padding: 0 3.817rpx; }
.chat-mic {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 72.519rpx;
  height: 72.519rpx;
  color: var(--cimoa-text-title);
  cursor: pointer;
}
.chat-mic > view { width: 45.802rpx; height: 45.802rpx; }
.chat-send {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 106.87rpx;
  height: 106.87rpx;
  border: 5.725rpx solid var(--cimoa-surface-card);
  border-radius: 50%;
  background: var(--cimoa-gradient-chat-send);
  box-shadow: var(--cimoa-shadow-connection-chat-send);
  color: var(--cimoa-text-inverse);
  cursor: pointer;
}
.chat-send[aria-disabled="true"], .chat-round[aria-disabled="true"], .chat-mic[aria-disabled="true"] { opacity: 0.5; cursor: default; }
.chat-send[aria-disabled="true"] { opacity: 1; }
.direct-chat-page--keyboard .chat-composer { margin-bottom: 15.267rpx; }
.chat-media-preview {
  position: relative;
  width: 100%;
  height: 572.519rpx;
  margin-top: 30.534rpx;
  overflow: hidden;
  border-radius: 38.168rpx;
}
</style>
