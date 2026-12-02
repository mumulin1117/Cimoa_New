<script setup>
import { computed, ref, onMounted, onUnmounted, watch } from 'vue'
import { onHide, onLoad, onShow } from '@dcloudio/uni-app'
import { use_app_store } from '@/stores/store.js'
import { use_write_loading } from '@/composables/useWriteLoading.js'
import { use_account_scope } from '@/composables/useAccountScope.js'
import { discover_destination, require_discover_destination_ready } from '@/utils/discoverNavigation.js'
import SecondaryPageFrame from '@/components/SecondaryPageFrame.vue'
import SourceIcon from '@/components/SourceIcon.vue'
import ProfilePhoto from '@/components/ProfilePhoto.vue'
import EventConfirmDialog from '@/components/EventConfirmDialog.vue'
import EventActionLoading from '@/components/EventActionLoading.vue'
import SafetyActionsMiniSheet from '@/components/SafetyActionsMiniSheet.vue'
import { voice_feed } from '@/stores/voiceFeed.js'
import { can_reply, has_listened, listened_seconds, reveal_progress } from '@/utils/voiceListening.js'
import ProfileVoiceIntro from '@/components/ProfileVoiceIntro.vue'
import { create_profile_photo_carousel } from '@/utils/profilePhotoCarousel.js'
import { use_entity_skeleton } from '@/composables/useEntitySkeleton.js'
import { use_discover_guide } from '@/composables/useDiscoverGuide.js'
import ContentSkeleton from '@/components/ContentSkeleton.vue'
import DiscoverGuide from '@/components/DiscoverGuide.vue'

const store = use_app_store()
const frame = ref(null)
const user_id = ref('')
const origin_conversation_id = ref('')
const photo_index = ref(0)
const sheet = ref('')
const error = ref('')
const active = ref(true)
const document_visible = ref(typeof document === 'undefined' || document.visibilityState !== 'hidden')
const navigating = ref(false)
const guide_presented = ref(false)
const was_available = ref(false)
const { is_loading, run_with_loading, cancel_loading } = use_write_loading()
const account_scope = use_account_scope(store, () => { cancel_loading(); sheet.value = ''; photo_index.value = 0 })
const person = computed(() => account_scope.is_current() ? store.user_by_id(user_id.value) : null)
const photos = computed(() => store.photos_for_user(user_id.value))
const goals = computed(() => store.goals_for_user(user_id.value))
const interests = computed(() => store.interests_for_user(user_id.value))
const questions = computed(() => store.questions_for_user(user_id.value))
const conversation = computed(() => store.current_conversations.find((row) => row.participant_id === user_id.value) || null)
const photo = computed(() => photos.value[photo_index.value] || null)
const is_self = computed(() => user_id.value === store.session.current_user_id)
const request_context = computed(() => store.introduction_context(user_id.value))
const voice = computed(() => voice_feed(store.data, store.clock_ms, { mine: is_self.value }).find(row => row.user_id === user_id.value))
const locked = computed(() => request_context.value.primary?.kind === 'introduction' && (!voice.value || !can_reply(user_id.value, voice.value.question_id, voice.value.audio_id, store)))
const voice_player = ref(null), played_seconds = ref(0)
const reveal = computed(() => is_self.value ? 1 : voice.value && has_listened(user_id.value, voice.value.question_id, voice.value.audio_id, store) ? 1 : reveal_progress(Math.max(played_seconds.value, voice.value ? listened_seconds(user_id.value, voice.value.question_id, voice.value.audio_id, store) : 0), voice.value?.duration_ms))
const photo_reveal = computed(() => ({ filter: `blur(${12 * (1 - reveal.value)}px)`, opacity: 0.55 + 0.45 * reveal.value }))
const primary_label = computed(() => is_self.value ? 'This is you' : request_context.value.primary?.label || 'Say hi')
const access_error = computed(() => store.hydration_status !== 'ready'
  ? 'Your data is unavailable. Please return and retry.'
  : !store.session.is_authenticated || !account_scope.is_current()
    ? 'Your session has expired. Please sign in again.'
    : !user_id.value || !person.value
      ? 'This profile is unavailable. It may be hidden, deleted or blocked.'
      : '')
const skeleton = use_entity_skeleton('profile', user_id, computed(() => !access_error.value && !is_self.value))
const details = computed(() => person.value ? [
  person.value.height_cm ? { icon: 'height', label: `${person.value.height_cm} cm` } : null,
  person.value.university ? { icon: 'university', label: person.value.university } : null,
  person.value.major ? { icon: 'book', label: person.value.major } : null,
  person.value.mbti ? { icon: 'puzzle', label: person.value.mbti } : null,
  person.value.country?.length ? { emoji: '🌏', label: person.value.country.join(', ') } : null,
  person.value.drinking ? { emoji: '🍷', label: person.value.drinking } : null,
  person.value.smoking ? { emoji: '🚭', label: person.value.smoking } : null,
  person.value.religion ? { emoji: '🕊️', label: person.value.religion } : null,
  person.value.clubs ? { icon: 'people', label: person.value.clubs } : null,
  person.value.location ? { icon: 'location', label: person.value.location } : null,
].filter(Boolean) : [])
const { open: guide_open, step: guide_step, busy: guide_busy, error: guide_error, is_loading: guide_loading, next_disabled: guide_next_disabled, next: guide_next, back: guide_back, skip: guide_skip, target_user_id: guide_user_id, mode: guide_mode } = use_discover_guide('profile', {
  ready: computed(() => guide_presented.value && !skeleton.value),
  user_id: () => user_id.value,
  available: () => !sheet.value && !is_loading.value && !access_error.value,
  element: () => frame.value?.$el,
  return_discover: () => back(),
})

onLoad(options => {
  user_id.value = String(options?.user_id || '')
  origin_conversation_id.value = String(options?.origin_conversation_id || '')
  was_available.value = !!store.user_by_id(user_id.value)
})
const carousel = create_profile_photo_carousel({
  can_advance: () => active.value && document_visible.value && !skeleton.value && !access_error.value && !sheet.value && !is_loading.value && !navigating.value && photos.value.length > 1,
  advance: () => { photo_index.value = (photo_index.value + 1) % photos.value.length },
})
const leave = () => { active.value = false; guide_presented.value = false; carousel.stop(); navigating.value = false; cancel_loading(); sheet.value = '' }
watch(() => photos.value.map(row => row.photo_id || row.media_url).join('|'), () => { photo_index.value = photos.value.length ? photo_index.value % photos.value.length : 0; carousel.restart() })
watch([active, document_visible, access_error, sheet, is_loading, navigating, skeleton], () => carousel.restart())
const visibility_changed = () => { document_visible.value = document.visibilityState !== 'hidden' }
onMounted(() => { if (typeof document !== 'undefined') document.addEventListener('visibilitychange', visibility_changed); carousel.restart() })
onHide(leave)
onUnmounted(() => { leave(); if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', visibility_changed) })
onShow(async () => {
  active.value = true
  if (typeof document !== 'undefined') visibility_changed()
  carousel.restart()
  error.value = ''
  if (account_scope.is_current() && was_available.value && store.hydration_status === 'ready' && !person.value) {
    try { await frame.value.navigate_relaunch('/pages/discover/index') } catch (cause) { error.value = cause.message }
  }
})

const conversation_route = () => discover_destination(store, 'chat', user_id.value)
const back_fallback = () => conversation.value?.conversation_id === origin_conversation_id.value ? conversation_route() : '/pages/discover/index'
const back = async () => {
  if (is_loading.value || sheet.value || navigating.value) return false
  navigating.value = true
  try { return await frame.value.navigate_back(back_fallback()) }
  catch (cause) { error.value = cause.message; return false }
  finally { navigating.value = false }
}
const change_photo = delta => {
  if (photos.value.length < 2) return
  photo_index.value = (photo_index.value + delta + photos.value.length) % photos.value.length
  carousel.restart()
  error.value = ''
}
const open_gallery = () => { if (!is_self.value && reveal.value < 1) { voice_player.value?.play(); return }; if (photo.value && !is_loading.value) { sheet.value = 'gallery'; error.value = '' } }
const say_hi = async () => {
  if (skeleton.value || is_loading.value || navigating.value || sheet.value || access_error.value || is_self.value || request_context.value.primary?.disabled) return
  if (locked.value) {
    if (voice.value && has_listened(user_id.value, voice.value.question_id, voice.value.audio_id, store)) await frame.value.navigate_forward('/pages/profile/voice-intro')
    else await voice_player.value?.play()
    return
  }
  navigating.value = true
  error.value = ''
  try {
    const primary = request_context.value.primary
    if (request_context.value.error || primary?.error || !primary?.destination) throw Error(request_context.value.error || primary?.error || 'This profile is unavailable.')
    if (primary.kind === 'chat') {
      const route = primary.destination
      if (conversation.value.conversation_id === origin_conversation_id.value) await frame.value.navigate_back(route)
      else await frame.value.navigate_forward(route)
      return
    }
    await frame.value.navigate_forward(require_discover_destination_ready(primary.destination))
  } catch (cause) { error.value = cause.message } finally { navigating.value = false }
}
const open_report = async () => {
  if (is_loading.value || access_error.value || is_self.value) return
  sheet.value = ''
  try { await frame.value.navigate_forward(`/pages/safety/report-user?target_user_id=${encodeURIComponent(user_id.value)}`) } catch (cause) { error.value = cause.message }
}
const confirm_block = async () => {
  if (is_loading.value || access_error.value || is_self.value) return
  error.value = ''
  const result = await run_with_loading(() => store.block_user(user_id.value))
  if (!active.value || result.reason === 'cancelled') return
  if (!result.success) { error.value = result.message; return }
  sheet.value = ''
  try { await frame.value.navigate_relaunch('/pages/discover/index') } catch (cause) { error.value = cause.message }
}
</script>

<template>
  <SecondaryPageFrame ref="frame" class="expanded-profile-page" :scroll-locked="!!sheet || is_loading || guide_open" @presented="guide_presented = true">
    <template #header>
      <view class="expanded-header">
        <view class="expanded-round" role="button" tabindex="0" aria-label="Back" :aria-disabled="is_loading || navigating || !!sheet" data-interaction="expanded.collapse.click.1" @click="back" @keydown.enter="back"><view class="expanded-icon"><SourceIcon name="back" /></view></view>
        <view v-if="person" class="expanded-heading"><text>{{ person.user_name }}{{ person.age === null ? '' : `, ${person.age}` }}</text><view v-if="person.verified" class="expanded-verified"><SourceIcon name="verified" /></view></view>
        <view v-if="person && !is_self" class="expanded-round" role="button" tabindex="0" aria-label="Safety actions" data-interaction="expanded.openSafetyMini.click.1" @click="sheet = 'safety'; error = ''" @keydown.enter="sheet = 'safety'; error = ''"><view class="expanded-icon"><SourceIcon name="more" /></view></view>
        <view v-else class="expanded-round-placeholder" />
      </view>
    </template>

    <view v-if="access_error" class="expanded-state" role="alert">{{ access_error }}</view>
    <ContentSkeleton v-else-if="skeleton" kind="profile" />
    <view v-else class="expanded-content">
      <view class="expanded-photo-card">
        <view class="expanded-photo" role="button" tabindex="0" :aria-label="`Open photo ${photo_index + 1} of ${photos.length}`" :data-interaction="`expanded.openGallery.click.${Math.min(photo_index + 1, 3)}`" @click="open_gallery" @keydown.enter="open_gallery"><ProfilePhoto :style="photo_reveal" :src="photo?.media_url || ''" :name="person.user_name" :position="photo?.focal_point || '50% 22%'" /></view>
        <ProfileVoiceIntro ref="voice_player" @progress="played_seconds = $event.seconds" v-if="voice && active && document_visible" :entry="voice" :intro="voice" :cover="photos[0]?.media_url || ''" :name="person.user_name" />
        <view v-if="photos.length > 1" class="expanded-photo-hit expanded-photo-hit--prev" role="button" tabindex="0" aria-label="Previous photo" data-interaction="expanded.prevPhoto.click.1" @click.stop="change_photo(-1)" @keydown.enter.stop="change_photo(-1)" />
        <view v-if="photos.length > 1" class="expanded-photo-hit expanded-photo-hit--next" role="button" tabindex="0" aria-label="Next photo" data-interaction="expanded.nextPhoto.click.1" @click.stop="change_photo(1)" @keydown.enter.stop="change_photo(1)" />
        <view v-if="photos.length > 1" class="expanded-dots"><view v-for="(_, index) in photos" :key="index" :class="{ active: index === photo_index }" /></view>
      </view>

      <view v-if="details.length" class="expanded-card expanded-tags"><view v-for="item in details" :key="item.label" class="expanded-tag"><view v-if="item.icon" class="expanded-tag-icon"><SourceIcon :name="item.icon" /></view><text v-else class="expanded-tag-emoji">{{ item.emoji }}</text><text>{{ item.label }}</text></view></view>
      <view v-if="person.bio" class="expanded-card expanded-bio"><text>{{ person.bio }}</text></view>
      <view v-if="goals.length" class="expanded-card"><view class="expanded-section-title"><view><SourceIcon name="people" /></view><text>Looking for</text></view><view class="expanded-chip-list"><view v-for="goal in goals" :key="goal.item_id" class="expanded-chip"><text>{{ goal.emoji }}</text><text>{{ goal.label }}</text></view></view></view>
      <view v-if="interests.length" class="expanded-card"><view class="expanded-section-title expanded-section-title--blue"><view><SourceIcon name="sparkle" /></view><text>Interests</text></view><view class="expanded-chip-list"><view v-for="interest in interests" :key="interest.item_id" class="expanded-chip"><text>{{ interest.emoji }}</text><text>{{ interest.label }}</text></view></view></view>
      <view v-if="questions.length" class="expanded-card"><view class="expanded-section-title expanded-section-title--blue"><view><SourceIcon name="sparkle" /></view><text>Ask me</text></view><view class="expanded-question-list"><text v-for="question in questions" :key="question.question_id">{{ question.text }}</text></view></view>
    </view>

    <template #footer>
      <view v-if="person" class="expanded-footer"><FeedbackToast v-if="error" :message="error" @dismiss="error = String()" /><view class="expanded-send" :style="{ opacity: 0.55 + 0.45 * reveal }" :class="{ 'expanded-send--waiting': (request_context.primary?.disabled) }" role="button" :tabindex="skeleton || (request_context.primary?.disabled) ? -1 : 0" :aria-disabled="skeleton || is_self || is_loading || navigating || !!request_context.primary?.disabled" data-interaction="expanded.sayHi.click.1" @click="say_hi" @keydown.enter="say_hi">{{ primary_label }}</view></view>
    </template>

    <template #overlays>
      <SafetyActionsMiniSheet :open="['safety', 'block'].includes(sheet)" :mode="sheet === 'block' ? 'block' : 'menu'" :user-name="person?.user_name" :busy="is_loading" :error="error" @close="sheet = ''; error = ''" @report="open_report" @open-block="sheet = 'block'; error = ''" @confirm-block="confirm_block" />
      <EventConfirmDialog :open="sheet === 'gallery'" :busy="false" :label="`${person?.user_name || 'Profile'} photo gallery`" close-interaction="expanded.gallery.close.click.1" style="--event-dialog-bottom: var(--app-safe-bottom);" @close="sheet = ''">
        <text class="event-dialog-title">Photo {{ photo_index + 1 }} of {{ photos.length }}</text>
        <view class="expanded-gallery"><ProfilePhoto :style="photo_reveal" :src="photo?.media_url || ''" :name="person?.user_name || 'Profile'" :position="photo?.focal_point || '50% 22%'" /></view>
        <view class="expanded-gallery-actions"><view role="button" tabindex="0" :aria-disabled="photos.length < 2" @click="change_photo(-1)" @keydown.enter="change_photo(-1)">Previous</view><view role="button" tabindex="0" :aria-disabled="photos.length < 2" @click="change_photo(1)" @keydown.enter="change_photo(1)">Next</view></view>
        <view class="event-dialog-secondary" role="button" tabindex="0" @click="sheet = ''" @keydown.enter="sheet = ''">Close</view>
      </EventConfirmDialog>
      <EventActionLoading :visible="is_loading" label="Blocking account…" />
      <DiscoverGuide :open="guide_open" :step="guide_step" :busy="guide_busy" :error="guide_error" :next-disabled="guide_next_disabled" :mode="guide_mode" :target-user-id="guide_user_id" @next="guide_next" @back="guide_back" @skip="guide_skip" />
      <EventActionLoading :visible="guide_loading" label="Updating your preferences…" />
    </template>
  </SecondaryPageFrame>
</template>

<style scoped>
.expanded-photo :deep(.profile-photo) { transition: filter 600ms ease, opacity 600ms ease; }
.expanded-send { transition: opacity 600ms ease; }
.expanded-profile-page { -webkit-font-smoothing: antialiased; }
.expanded-header { display: flex; align-items: center; justify-content: space-between; min-height: 103.053rpx; padding: 11.45rpx 38.168rpx 0; }
.expanded-round {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 88rpx;
  height: 88rpx;
  border-radius: 50%;
  background: var(--cimoa-surface-card);
  box-shadow: var(--cimoa-shadow-header);
  color: var(--cimoa-text-title);
  cursor: pointer;
}
.expanded-round-placeholder { width: 88rpx; }
.expanded-icon { width: 45.802rpx; height: 45.802rpx; }
.expanded-heading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 13.359rpx;
  min-width: 0;
  padding: 0 15.267rpx;
}
.expanded-heading > text {
  min-width: 0;
  overflow: hidden;
  color: var(--cimoa-text-title);
  font-size: 43.893rpx;
  font-weight: 600;
  letter-spacing: -0.01em;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.expanded-verified { flex: none; width: 38.168rpx; height: 38.168rpx; }
.expanded-content { padding: 22.901rpx 38.168rpx 190.84rpx; }
.expanded-photo-card {
  position: relative;
  width: 100%;
  aspect-ratio: 3 / 4;
  overflow: hidden;
  border-radius: 32rpx;
  box-shadow: var(--cimoa-shadow-discover-photo);
}
.expanded-photo { position: absolute; inset: 0; cursor: pointer; }
.expanded-photo-hit {
  position: absolute;
  top: 0;
  bottom: 122.137rpx;
  z-index: 2;
  width: 35%;
  cursor: pointer;
}
.expanded-photo-hit--prev { left: 0; }
.expanded-photo-hit--next { right: 0; }
.expanded-dots {
  position: absolute;
  top: 26.718rpx;
  right: 26.718rpx;
  left: 26.718rpx;
  z-index: 4;
  display: flex;
  gap: 11.45rpx;
}
.expanded-dots view { flex: 1; height: 5.725rpx; border-radius: 3.817rpx; background: var(--cimoa-surface-profile-dot-inactive); }
.expanded-dots .active { background: var(--cimoa-surface-card); }
.expanded-card { margin-top: 30.534rpx; padding: 34.351rpx; border-radius: 32rpx; background: var(--cimoa-surface-card); box-shadow: var(--cimoa-shadow-card); }
.expanded-tags { display: flex; flex-wrap: wrap; gap: 15.267rpx; margin-top: 38.168rpx; }
.expanded-tag, .expanded-chip {
  display: flex;
  align-items: center;
  gap: 11.45rpx;
  min-height: 64.885rpx;
  padding: 0 22.901rpx;
  border-radius: 32.443rpx;
  color: var(--cimoa-text-profile-bio);
  background: var(--cimoa-surface-tinted);
  font-size: 24rpx;
  font-weight: 400;
  line-height: 1.3;
}
.expanded-tag-icon { width: 34.351rpx; height: 34.351rpx; color: var(--cimoa-text-title); }
.expanded-tag-emoji { font-size: 24rpx; line-height: 1.3; }
.expanded-bio {
  color: var(--cimoa-text-profile-bio);
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif !important;
  font-size: 34rpx;
  font-weight: 400;
  line-height: 1.5;
  text-align: left;
}
.expanded-section-title {
  display: flex;
  align-items: center;
  gap: 19.084rpx;
  color: var(--cimoa-text-title);
  font-size: 41.985rpx;
  font-weight: 700;
  letter-spacing: -0.01em;
}
.expanded-section-title > view {
  width: 68.702rpx;
  height: 68.702rpx;
  padding: 17.176rpx;
  border-radius: 50%;
  color: var(--cimoa-text-profile-goal-icon);
  background: var(--cimoa-surface-profile-goal-icon);
}
.expanded-section-title--blue > view { color: var(--cimoa-text-profile-interest-icon); background: var(--cimoa-surface-profile-interest-icon); }
.expanded-chip-list { display: flex; flex-wrap: wrap; gap: 15.267rpx; margin-top: 22.901rpx; }
.expanded-question-list { display: flex; flex-direction: column; gap: 15.267rpx; margin-top: 22.901rpx; }
.expanded-question-list text {
  padding: 22.901rpx 26.718rpx;
  border-radius: 30.534rpx;
  color: var(--cimoa-text-profile-bio);
  background: var(--cimoa-surface-tinted);
  font-size: 28.626rpx;
  line-height: 1.4;
}
.expanded-footer { padding: 15.267rpx 38.168rpx 64.885rpx; }
.expanded-send {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100rpx;
  border-radius: 57.252rpx;
  color: var(--cimoa-text-inverse);
  background: var(--cimoa-gradient-primary);
  box-shadow: var(--cimoa-shadow-primary);
  font-size: 34rpx;
  font-weight: 600;
  cursor: pointer;
}
.expanded-send[aria-disabled="true"] { opacity: 0.5; cursor: default; }
.expanded-send--waiting[aria-disabled="true"] { color: var(--cimoa-text-connection-muted); background: var(--cimoa-surface-tinted); box-shadow: none; opacity: 1; }
.expanded-error {
  display: block;
  margin-bottom: 11.45rpx;
  color: var(--cimoa-status-danger);
  font-size: 25.763rpx;
  line-height: 1.4;
  overflow-wrap: anywhere;
}
.expanded-state {
  margin: 45.802rpx 38.168rpx;
  padding: 45.802rpx;
  border-radius: 32rpx;
  color: var(--cimoa-text-secondary);
  background: var(--cimoa-surface-empty);
  font-size: 30.534rpx;
  line-height: 1.5;
}
.expanded-gallery { position: relative; height: 763.359rpx; margin-top: 30.534rpx; overflow: hidden; border-radius: 38.168rpx; }
.expanded-gallery-actions { display: flex; gap: 15.267rpx; margin-top: 22.901rpx; }
.expanded-gallery-actions view {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 83.969rpx;
  border-radius: 41.985rpx;
  color: var(--cimoa-text-title);
  background: var(--cimoa-surface-tinted);
  font-size: 28.626rpx;
  font-weight: 600;
  cursor: pointer;
}
.expanded-gallery-actions view[aria-disabled="true"] { opacity: 0.5; cursor: default; }
</style>
