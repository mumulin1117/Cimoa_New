<script setup>
import { computed } from 'vue'
import { use_app_store } from '@/stores/store.js'
const store = use_app_store()
const emit = defineEmits(['open'])
const event = computed(() => store.today_campus_event)
</script>

<template>
  <view class="today">
    <text class="heading">Today on campus</text>
    <view v-if="event" class="recommendation" role="button" tabindex="0" data-interaction="home.today.event"
      @click="emit('open', 'event', event.event_id)" @keydown.enter="emit('open', 'event', event.event_id)" @keydown.space.prevent="emit('open', 'event', event.event_id)">
      <image class="cover" :src="event.image_url" mode="aspectFill" />
      <view class="event-info">
        <text class="name">{{ event.title }}</text>
        <text class="meta">{{ event.date_label }} · {{ event.location_label }} · {{ event.participant_count }} going</text>
      </view>
    </view>
    <text v-else class="subtitle">No more events today.</text>
  </view>
</template>

<style scoped>
.today { padding: 26rpx 0 48rpx; }
.heading { display: block; font-size: var(--tab-section-title-size); font-weight: 700; line-height: 1.2; }
.subtitle, .meta { display: block; color: var(--cimoa-text-secondary); font-size: 28rpx; line-height: 1.4; }
.subtitle { margin: 8rpx 0 24rpx; }
.recommendation {
  display: flex;
  align-items: center;
  gap: 24rpx;
  min-height: 168rpx;
  margin-top: 24rpx;
  padding: 0 16rpx;
  border-radius: 32rpx;
  background: var(--cimoa-surface-card);
  box-shadow: var(--cimoa-shadow-card);
  cursor: pointer;
}
.event-info { min-width: 0; }
.cover { width: 160rpx; height: 120rpx; border-radius: 24rpx; flex: none; }
.name { display: block; font-size: 34rpx; font-weight: 600; }
.name, .meta { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
</style>
