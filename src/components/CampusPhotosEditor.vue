<script setup>
import { computed, ref, onUnmounted } from 'vue'
import { onHide, onShow } from '@dcloudio/uni-app'
import { use_app_store } from '@/stores/store.js'
import { choose_images } from '@/utils/mediaCapabilities.js'
import { use_write_loading } from '@/composables/useWriteLoading.js'
import UserAvatar from './UserAvatar.vue'
import ProfilePhoto from './ProfilePhoto.vue'
import SourceIcon from './SourceIcon.vue'
import EventActionLoading from './EventActionLoading.vue'
const props = defineProps({ onboarding: Boolean, avatarOnly: Boolean, accountId: String })
const store = use_app_store()
const photos = computed(() => store.current_photos)
const hints = ['A corner of your campus', "The best meal you've had lately", "What you've been up to"]
const error = ref(''), selecting = ref(false)
const { is_loading, run_with_loading, cancel_loading } = use_write_loading()
let active = true, generation = 0
function cancel() { active = false; generation++; selecting.value = false; cancel_loading() }
onShow(() => { active = true })
onHide(cancel)
onUnmounted(cancel)
async function pick(position = -1) {
  if (!active || selecting.value || is_loading.value) return
  const context = store.auth_context, token = generation
  selecting.value = true; error.value = ''
  try {
    const files = await choose_images(1)
    if (!active || token !== generation || context !== store.auth_context || !files.length) return
    const result = await run_with_loading(async scope => {
      if (position < 0) {
        const saved = await store.save_media(files[0], 'image', 0, scope)
        if (!saved.success) return saved
        const updated = await store.save_profile_photos([saved.data.media_id], { avatar: true, ...scope })
        if (!updated.success) await store.discard_media(saved.data.media_id)
        return updated
      }
      const photo = photos.value[position]
      if (props.onboarding) return store.add_onboarding_photos(files, photo?.photo_id || null, props.accountId, scope)
      const rows = [...photos.value]
      const next = { photo_id: photo?.photo_id, blob: files[0] }
      if (photo) rows[position] = next
      else rows.push(next)
      return store.save_profile_edit({}, rows, store.data.session.account_id, scope)
    })
    if (result.message) error.value = result.message
  } catch (cause) { if (active && token === generation) error.value = cause.message }
  finally { if (token === generation) selecting.value = false }
}
</script>
<template>
  <view class="campus-photos">
    <text class="section-title">Your avatar</text>
    <text class="hint">Add a photo so people can recognise you</text>
    <view class="avatar-picker" role="button" tabindex="0" aria-label="Choose your avatar" :aria-disabled="selecting || is_loading" data-interaction="profile.avatar.choose" @click="pick()" @keydown.enter="pick()"><UserAvatar :src="store.current_user?.avatar_url" :name="store.current_user?.user_name || ''" /><view class="camera"><SourceIcon name="camera" /></view></view>
    <template v-if="!avatarOnly">
      <view class="album-section"><text class="section-title">Your campus album</text><view class="photo-slots">
        <view v-for="(hint, index) in hints" :key="hint" class="photo-slot" role="button" tabindex="0" :aria-label="photos[index] ? 'Replace photo ' + (index + 1) : hint" :aria-disabled="selecting || is_loading" data-interaction="profile.album.choose" @click="pick(index)" @keydown.enter="pick(index)"><ProfilePhoto v-if="photos[index]" :src="photos[index].media_url" name="Your campus photo" /><text v-else>{{ hint }}</text></view>
      </view></view>
    </template>
    <text v-if="error" class="error" role="alert">{{ error }}</text>
    <EventActionLoading :visible="is_loading" label="Updating your photos…" />
  </view>
</template>
<style scoped>
.section-title { display: block; font-size: 36rpx; font-weight: 700; line-height: 1.2; }
.hint { display: block; margin-top: 16rpx; font-size: 28rpx; color: var(--cimoa-text-secondary); }
.avatar-picker { position: relative; width: 160rpx; height: 160rpx; margin-top: 24rpx; border-radius: 50%; }
.avatar-picker :deep(.user-avatar) { overflow: hidden; border-radius: 50%; }
.camera { position: absolute; bottom: 0; right: 0; width: 48rpx; height: 48rpx; padding: 8rpx; border-radius: 50%; background: var(--cimoa-surface-card); color: var(--cimoa-icon-primary); }
.album-section { margin-top: 48rpx; padding-top: 48rpx; border-top: 1px solid var(--cimoa-surface-border); }
.photo-slots { display: flex; gap: 24rpx; margin-top: 24rpx; }
.photo-slot {
  position: relative;
  display: grid;
  place-items: center;
  width: 200rpx;
  height: 200rpx;
  padding: 16rpx;
  overflow: hidden;
  border: 1px dashed var(--cimoa-surface-outline);
  border-radius: 28rpx;
  font-size: 24rpx;
  line-height: 1.3;
  color: var(--cimoa-text-secondary);
}
.error { display: block; margin-top: 24rpx; color: var(--cimoa-status-danger); }
</style>
