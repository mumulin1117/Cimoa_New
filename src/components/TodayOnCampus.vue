<script setup>
import { computed } from 'vue'
import { use_app_store } from '@/stores/store.js'
import { voice_feed } from '@/stores/voiceFeed.js'
import { event_feed } from '@/stores/eventSelectors.js'
import RequestAudioPlayer from './RequestAudioPlayer.vue'
import UserAvatar from './UserAvatar.vue'
import { remember_voice } from '@/utils/voiceListening.js'
function heard(row, ratio) {
  if (ratio >= 0.8) remember_voice(JSON.stringify([store.auth_context, row.user_id, row.question_id, row.audio_id]))
}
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
    <text class="heading">Today on campus</text><text class="subtitle">Events happening today, and voices of people going.</text>
    <view v-for="event in events" :key="event.event_id" class="row" role="button" tabindex="0" data-interaction="home.today.event" @click="emit('open', 'event', event.event_id)" @keydown.enter="emit('open', 'event', event.event_id)">
      <image class="cover" :src="event.image_url" mode="aspectFill" /><view><text class="name">{{ event.title }}</text><text class="meta">{{ event.date_label }} · {{ event.location }}</text></view>
    </view>
    <text v-if="!events.length" class="subtitle">No more events today.</text>
    <view v-for="row in voices" :key="row.audio_id" class="voice">
      <view class="voice-link" role="button" tabindex="0" data-interaction="home.today.voice" @click="emit('open', 'voice', row.user_id)" @keydown.enter="emit('open', 'voice', row.user_id)">
        <view class="avatar"><UserAvatar :src="store.user_by_id(row.user_id)?.avatar_url" :name="store.user_by_id(row.user_id)?.user_name" /></view>
        <view><text class="name">{{ store.user_by_id(row.user_id)?.user_name }}</text><text class="meta">{{ row.question_text }}</text></view>
      </view>
      <RequestAudioPlayer feed :src="row.audio_url" :duration="row.duration_ms" @progress="ratio => heard(row, ratio)" />
    </view>
  </view>
</template>

<style scoped>
.today { padding: 22rpx 0; }
.heading { display: block; font-size: 54rpx; font-weight: 800; }
.subtitle, .meta { display: block; color: var(--cimoa-text-secondary); font-size: 27rpx; }
.subtitle { margin: 6rpx 0 18rpx; }
.row, .voice { margin-top: 12rpx; padding: 16rpx 22rpx; border-radius: 30rpx; background: var(--cimoa-surface-card); box-shadow: var(--cimoa-shadow-card); }
.row, .voice-link { display: flex; align-items: center; gap: 20rpx; }
.cover { width: 86rpx; height: 80rpx; border-radius: 18rpx; flex: none; }
.name { display: block; font-size: 32rpx; font-weight: 700; }
.avatar { width: 66rpx; height: 66rpx; overflow: hidden; border-radius: 50%; }
</style>
