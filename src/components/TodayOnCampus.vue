<script setup>
import { computed } from 'vue'
import { use_app_store } from '@/stores/store.js'
import { voice_feed } from '@/stores/voiceFeed.js'
import { event_feed } from '@/stores/eventSelectors.js'
import RequestAudioPlayer from './RequestAudioPlayer.vue'
import UserAvatar from './UserAvatar.vue'
const store = use_app_store()
const emit = defineEmits(['open'])
const events = computed(() => {
  const today = store.active_event_tab === 'Today' ? store.event_feed : event_feed(store.data, store.clock_ms, 'Today')
  return [...today].sort((a, b) => a.starts_at - b.starts_at).slice(0, 2)
})
const voices = computed(() => {
  const ids = new Set(events.value.map(event => event.event_id))
  return voice_feed(store.data, store.clock_ms).filter(person => person.event_ids.some(id => ids.has(id))).slice(0, 3)
})
</script>

<template>
  <view class="today">
    <text class="heading">Today on campus</text><text class="subtitle">Events happening today, and people going.</text>
    <view v-for="event in events" :key="event.event_id" class="row" role="button" tabindex="0" data-interaction="home.today.event" @click="emit('open', 'event', event.event_id)" @keydown.enter="emit('open', 'event', event.event_id)">
      <image class="cover" :src="event.image_url" mode="aspectFill" /><view><text class="name">{{ event.title }}</text><text class="meta">{{ event.date_label }} · {{ event.location }} · {{ event.participant_count }} going</text></view>
    </view>
    <text v-if="!events.length" class="subtitle">No more events today.</text>
    <view v-for="row in voices" :key="row.audio_id" class="voice" role="button" tabindex="0" data-interaction="home.today.voice" @click="emit('open', 'voice', row.user_id)" @keydown.enter.self="emit('open', 'voice', row.user_id)">
      <view class="voice-link">
        <view class="avatar"><UserAvatar :src="store.user_by_id(row.user_id)?.avatar_url" :name="store.user_by_id(row.user_id)?.user_name" /></view>
        <view><text class="name">{{ store.user_by_id(row.user_id)?.user_name }}</text><text class="meta">{{ row.university }}</text></view>
      </view>
      <RequestAudioPlayer feed :src="row.audio_url" :duration="row.duration_ms" :entry="row" />
    </view>
  </view>
</template>

<style scoped>
.today { padding: 26rpx 0 48rpx; }
.heading { display: block; font-size: 36rpx; font-weight: 700; line-height: 1.2; }
.subtitle, .meta { display: block; color: var(--cimoa-text-secondary); font-size: 28rpx; line-height: 1.4; }
.subtitle { margin: 8rpx 0 24rpx; }
.row {
  display: flex;
  align-items: center;
  gap: 24rpx;
  height: 168rpx;
  margin-bottom: 24rpx;
  padding: 0 16rpx;
  border-radius: 32rpx;
  background: var(--cimoa-surface-card);
  box-shadow: var(--cimoa-shadow-card);
}
.row > view, .voice-link > view:last-child { min-width: 0; }
.cover { width: 160rpx; height: 120rpx; border-radius: 24rpx; flex: none; }
.name { display: block; font-size: 34rpx; font-weight: 600; }
.name, .meta { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.voice { display: flex; align-items: center; gap: 16rpx; height: 112rpx; margin-bottom: 16rpx; }
.voice-link { display: flex; flex: 1; align-items: center; gap: 24rpx; min-width: 0; }
.avatar { width: 88rpx; height: 88rpx; overflow: hidden; border-radius: 50%; flex: none; }
.voice :deep(.request-audio-wave), .voice :deep(.request-audio-duration) { display: none; }
.voice :deep(.request-audio-row) { margin: 0; height: 96rpx; }
</style>
