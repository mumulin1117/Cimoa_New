<script setup>
import { computed } from 'vue'
import { use_app_store } from '@/stores/store.js'
import ProfilePhoto from './ProfilePhoto.vue'
const props = defineProps({ userId: String, name: String, progress: { type: Number, default: 0 }, tall: Boolean, photosMode: Boolean })
const store = use_app_store()
const photos = computed(() => store.photos_for_user(props.userId))
const reveal = computed(() => ({ filter: `blur(${12 * (1 - props.progress)}px)`, opacity: 0.55 + 0.45 * props.progress }))
</script>
<template>
  <view class="campus-album" :class="{ tall, photos: photosMode }">
    <!-- 模糊半径使用 CSS px，初始 12px 约等于 24rpx。 -->
    <swiper v-if="photos.length" class="album-swiper" indicator-color="var(--cimoa-text-secondary)" indicator-active-color="var(--cimoa-text-link)" :indicator-dots="progress >= 1 && photos.length > 1" :disable-touch="progress < 1" :style="reveal">
      <swiper-item v-for="photo in photos" :key="photo.photo_id"><ProfilePhoto :src="photo.media_url" :name="name || ''" :position="photo.focal_point || '50% 50%'" /></swiper-item>
    </swiper>
    <text v-else class="album-empty">No photos yet</text>
  </view>
</template>
<style scoped>
.campus-album { height: 520rpx; border-radius: 32rpx; overflow: hidden; background: var(--cimoa-surface-tinted); }
.campus-album.tall { height: 560rpx; }
.campus-album.photos { height: 860rpx; }
.album-swiper { width: 100%; height: 100%; transition: filter 600ms ease, opacity 600ms ease; }
.album-empty { display: grid; height: 100%; place-items: center; color: var(--cimoa-text-secondary); }
@media (prefers-reduced-motion: reduce) { .album-swiper { transition: none; } }
</style>
