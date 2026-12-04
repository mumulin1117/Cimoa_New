<script setup>
import { Teleport, computed, ref, watch, onUnmounted } from 'vue'
import { onLoad, onShow, onHide } from '@dcloudio/uni-app'
import { use_app_store } from '@/stores/store.js'
import { use_discover_guide } from '@/composables/useDiscoverGuide.js'
import DiscoverGuide from '@/components/DiscoverGuide.vue'
import ActionLoading from '@/components/ActionLoading.vue'
import { use_send_surface_source } from '@/composables/useSendSurface.js'
import { match_preferences_surface } from '@/utils/sendSurface.js'
import { switch_tab_route } from '@/utils/routeTransition.js'
import { show_toast, toast } from '@/utils/toast.js'
import MainTabFrame from '@/components/MainTabFrame.vue'
import DiscoverHeroHeader from '@/components/DiscoverHeroHeader.vue'
import VoiceFeedCard from '@/components/VoiceFeedCard.vue'
const store = use_app_store(), frame = ref(null), navigating = ref(false), error = ref('')
const voices = computed(() => store.discover_voices)
const current_voice = computed(() => store.current_discover_voice)
const content_loading = ref(true)
const preferences = use_send_surface_source({ controller: match_preferences_surface, identity: () => ({ auth_context: store.auth_context, user_id: store.session.current_user_id }), element: () => frame.value?.$el || frame.value })
const guide = use_discover_guide('discover', {
  ready: computed(() => !content_loading.value),
  available: () => !navigating.value && !preferences.busy.value,
  user_id: () => current_voice.value?.user_id || '',
  element: () => frame.value?.$el,
  open_profile: () => open('/pages/discover/profile?user_id=' + encodeURIComponent(current_voice.value.user_id)),
  open_intro: () => {
    const action = store.discover_guide_greeting
    if (action?.kind !== 'introduction') return false
    return open(action.destination)
  },
})
let visible = false, notice_id = null
async function open(url) {
  if (navigating.value || !url) return false
  navigating.value = true; error.value = ''
  try {
    if (url === '/pages/events/index') await switch_tab_route(url)
    else if (url === '/pages/auto-match/preferences') await preferences.navigate(store.session.current_user_id, () => frame.value.navigate_forward(url))
    else return await frame.value.navigate_forward(url)
  } catch (cause) { error.value = cause.message; return false }
  finally { navigating.value = false }
}
const can_meet_next = computed(() => !!current_voice.value && !content_loading.value && !guide.open.value && !navigating.value && !preferences.busy.value)
function next_person() {
  if (!visible || !can_meet_next.value) return
  const index = voices.value.indexOf(current_voice.value)
  if (index < 0) return
  store.discover_voice_index = (index + 1) % voices.value.length
  store.requested_voice = ''
  store.autoplay_voice = ''
}
function check_request() {
  if (!visible || store.hydration_status !== 'ready' || !store.requested_voice) return
  if (voices.value.some(row => row.user_id === store.requested_voice)) return
  store.requested_voice = ''; store.autoplay_voice = ''
  notice_id = show_toast("We couldn't find that person.", { duration: 3000, placement: 'tab' })
}
watch([voices, () => store.requested_voice], check_request)
onLoad(options => { if (options?.voice) store.requested_voice = String(options.voice) })
onShow(() => { visible = true; check_request() })
function hide() { visible = false; if (notice_id) toast.dismiss(notice_id); notice_id = null }
onHide(hide)
onUnmounted(hide)

</script>
<template>
  <Teleport to="#cimoa-match-preferences-surface-source" :disabled="!preferences.borrowed.value">
    <MainTabFrame ref="frame" class="discover-page" route="pages/discover/index" header-owns-safe-area
      pull-to-refresh refresh-interaction="discover.person.next.pull" :refresh-enabled="can_meet_next" @refresh="next_person"
      :scroll-locked="guide.open.value" @content-loading="content_loading = $event">
      <template #header>
        <DiscoverHeroHeader @profile="open('/pages/profile/index')" @preferences="open('/pages/auto-match/preferences')" />
      </template>
      <view class="discover-content">
        <Transition name="person" mode="out-in">
          <VoiceFeedCard v-if="current_voice" :key="JSON.stringify([store.auth_context, current_voice.user_id, current_voice.question_id, current_voice.audio_id])"
            class="person-card" :entry="current_voice" next-person :autoplay="store.autoplay_voice === current_voice.user_id"
            @attempted="store.autoplay_voice = ''" @navigate="open" @next="next_person" />
        </Transition>
        <view v-if="!current_voice" class="discover-state"><text>No one here yet — join an event to meet people there</text><view class="explore" role="button" tabindex="0" data-interaction="discover.voices.events" @click="open('/pages/events/index')" @keydown.enter="open('/pages/events/index')">Explore events</view></view>
        <text v-if="error" class="error" role="alert">{{ error }}</text>
      </view>
      <template #overlays>
        <DiscoverGuide :open="guide.open.value" :step="guide.step.value" :busy="guide.busy.value" :error="guide.error.value" :target-user-id="guide.target_user_id.value" @next="guide.next" @back="guide.back" @skip="guide.skip" />
        <ActionLoading :visible="guide.is_loading.value" label="Updating your preferences…" scope="discover-guide" />
      </template>
    </MainTabFrame>
  </Teleport>
</template>
<style scoped>
.discover-content { padding: 0 32rpx 48rpx; }
.person-enter-active { animation: person-arrive 300ms ease-out both; }
.person-leave-active { transition: opacity 200ms ease; }
.person-leave-to { opacity: 0; }
.discover-state { padding: 32rpx; border-radius: 32rpx; font-size: 34rpx; line-height: 1.45; background: var(--cimoa-surface-card); }
.explore { display: grid; place-items: center; min-height: 100rpx; margin-top: 24rpx; border-radius: 100rpx; font-weight: 600; background: var(--cimoa-gradient-primary); color: var(--cimoa-text-inverse); }
.error { display: block; margin-top: 24rpx; color: var(--cimoa-status-danger); }
@keyframes person-arrive { from { opacity: 0; transform: translateY(16rpx); } to { opacity: 1; transform: translateY(0); } }
@media (prefers-reduced-motion: reduce) { .person-enter-active, .person-leave-active { animation: none; transition: none; } }
</style>
