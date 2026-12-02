<script setup>
import { Teleport, computed, ref, watch, onUnmounted } from 'vue'
import { onLoad, onShow, onHide } from '@dcloudio/uni-app'
import { use_app_store } from '@/stores/store.js'
import { discovery_choices, voice_feed } from '@/stores/voiceFeed.js'
import { use_write_loading } from '@/composables/useWriteLoading.js'
import { use_send_surface_source } from '@/composables/useSendSurface.js'
import { match_preferences_surface } from '@/utils/sendSurface.js'
import { switch_tab_route } from '@/utils/routeTransition.js'
import { show_toast, toast } from '@/utils/toast.js'
import MainTabFrame from '@/components/MainTabFrame.vue'
import DiscoverHeroHeader from '@/components/DiscoverHeroHeader.vue'
import VoiceFeedCard from '@/components/VoiceFeedCard.vue'
import EventActionLoading from '@/components/EventActionLoading.vue'
const store = use_app_store(), frame = ref(null), navigating = ref(false), error = ref('')
const mode = computed(() => store.discover_mode)
const voices = computed(() => voice_feed(store.data, store.clock_ms, { discover: true }))
const all_voices = computed(() => voice_feed(store.data, store.clock_ms))
const current_voice = computed(() => all_voices.value.find(row => row.user_id === store.requested_voice) || voices.value[store.discover_voice_index % voices.value.length])
const { is_loading, run_with_loading } = use_write_loading()
const filter_labels = { campus: 'My university', event: 'Going to the same event' }
async function toggle_filter(key) {
  if (is_loading.value) return
  const value = store.discover_filters[key] === 'All' ? discovery_choices[key][1] : 'All'
  const result = await run_with_loading(() => store.update_discover_filter(key, value))
  if (result.success) { store.requested_voice = ''; store.discover_voice_index = 0 }
  else if (result.message) error.value = result.message
}
const preferences = use_send_surface_source({ controller: match_preferences_surface, identity: () => ({ auth_context: store.auth_context, user_id: store.session.current_user_id }), element: () => frame.value?.$el || frame.value })
let visible = false, notice_id = null
async function open(url) {
  if (navigating.value || !url) return
  navigating.value = true; error.value = ''
  try {
    if (url === '/pages/events/index') await switch_tab_route(url)
    else if (url === '/pages/auto-match/preferences') await preferences.navigate(store.session.current_user_id, () => frame.value.navigate_forward(url))
    else await frame.value.navigate_forward(url)
  } catch (cause) { error.value = cause.message }
  finally { navigating.value = false }
}
function select_mode() {
  if (navigating.value) return
  store.discover_mode = mode.value === 'Photos' ? 'Voices' : 'Photos'
}
function next_person() {
  store.requested_voice = ''
  store.autoplay_voice = ''
  store.discover_voice_index++
}
async function select_filter(key, event) {
  const value = discovery_choices[key][Number(event.detail.value)]
  const result = await run_with_loading(() => store.update_discover_filter(key, value))
  if (result.success) { store.requested_voice = ''; store.discover_voice_index = 0 }
  else if (result.message) error.value = result.message
}
function check_request() {
  if (!visible || store.hydration_status !== 'ready' || !store.requested_voice) return
  if (all_voices.value.some(row => row.user_id === store.requested_voice)) return
  store.requested_voice = ''; store.autoplay_voice = ''
  notice_id = show_toast("We couldn't find that person.", { duration: 3000, placement: 'tab' })
}
watch([all_voices, () => store.requested_voice], check_request)
onLoad(options => { if (options?.voice) store.requested_voice = String(options.voice) })
onShow(() => { visible = true; check_request() })
function hide() { visible = false; if (notice_id) toast.dismiss(notice_id); notice_id = null }
onHide(hide)
onUnmounted(hide)

</script>
<template>
  <Teleport to="#cimoa-match-preferences-surface-source" :disabled="!preferences.borrowed.value">
    <MainTabFrame ref="frame" class="discover-page" route="pages/discover/index" header-owns-safe-area>
      <template #header>
        <DiscoverHeroHeader :photos="mode === 'Photos'" @profile="open('/pages/profile/index')" @preferences="open('/pages/auto-match/preferences')" @photos="select_mode" />
        <scroll-view class="filter-scroll" scroll-x :show-scrollbar="false"><view class="discover-filters">
          <view v-for="(label, key) in filter_labels" :key="key" class="filter-hit" role="button" tabindex="0" :aria-pressed="store.discover_filters[key] !== 'All'" :aria-disabled="is_loading" :data-interaction="'discover.filter.' + key" @click="toggle_filter(key)" @keydown.enter="toggle_filter(key)"><view class="filter-chip" :class="{ selected: store.discover_filters[key] !== 'All' }">{{ label }}</view></view>
          <picker class="filter-hit" mode="selector" :range="discovery_choices.sort" aria-label="Sort" :value="discovery_choices.sort.indexOf(store.discover_filters.sort)" @change="select_filter('sort', $event)"><view class="filter-chip selected">{{ store.discover_filters.sort }}</view></picker>
        </view></scroll-view>
        <text v-if="mode === 'Photos'" class="mode-note">Photos are just a part of it — take your time.</text>
      </template>
      <view class="discover-content">
        <Transition name="person" mode="out-in"><VoiceFeedCard v-if="current_voice" :key="store.auth_context + current_voice.audio_id + mode" class="person-card" :entry="current_voice" :photos-only="mode === 'Photos'" :next-person="mode !== 'Photos'" :autoplay="store.autoplay_voice === current_voice.user_id" @attempted="store.autoplay_voice = ''" @navigate="open" @next="next_person" /></Transition>
        <view v-if="!current_voice" class="discover-state"><text>No one here yet — join an event to meet people there</text><view class="explore" role="button" tabindex="0" data-interaction="discover.voices.events" @click="open('/pages/events/index')" @keydown.enter="open('/pages/events/index')">Explore events</view></view>
        <text v-if="error" class="error" role="alert">{{ error }}</text>
      </view>
      <template #overlays><EventActionLoading :visible="is_loading" label="Updating filters…" /></template>
    </MainTabFrame>
  </Teleport>
</template>
<style scoped>
.discover-content { padding: 0 32rpx 48rpx; }
.discover-filters { display: flex; gap: 16rpx; padding: 0 32rpx 16rpx; }
.filter-chip { display: flex; align-items: center; height: 64rpx; padding: 0 28rpx; border-radius: 32rpx; background: var(--cimoa-surface-tinted); font-size: 28rpx; font-weight: 500; white-space: nowrap; color: var(--cimoa-text-secondary); }
.filter-hit { display: flex; align-items: center; min-height: 88rpx; flex: none; }
.filter-chip.selected { border: 1px solid var(--cimoa-surface-transparent); background: var(--cimoa-gradient-card-fill) padding-box, var(--cimoa-gradient-event-filter-border) border-box; color: var(--cimoa-text-primary); }
.mode-note { display: block; margin: 0 32rpx 24rpx; font-size: 28rpx; color: var(--cimoa-text-secondary); }
.person-enter-active { animation: person-arrive 300ms ease-out both; }
.person-leave-active { transition: opacity 200ms ease; }
.person-leave-to { opacity: 0; }
.discover-state { padding: 32rpx; border-radius: 32rpx; font-size: 34rpx; line-height: 1.45; background: var(--cimoa-surface-card); }
.explore { display: grid; place-items: center; min-height: 100rpx; margin-top: 24rpx; border-radius: 100rpx; font-weight: 600; background: var(--cimoa-gradient-primary); color: var(--cimoa-text-inverse); }
.error { display: block; margin-top: 24rpx; color: var(--cimoa-status-danger); }
@keyframes person-arrive { from { opacity: 0; transform: translateY(16rpx); } to { opacity: 1; transform: translateY(0); } }
@media (prefers-reduced-motion: reduce) { .person-enter-active, .person-leave-active { animation: none; transition: none; } }
</style>
