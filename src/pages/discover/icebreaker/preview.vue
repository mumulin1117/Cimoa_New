<script setup>
import { ref } from 'vue'
import { onLoad, onReady } from '@dcloudio/uni-app'
import { replace_route } from '@/utils/routeTransition.js'
import SecondaryPageFrame from '@/components/SecondaryPageFrame.vue'

const destination = ref('')
const error = ref('')
// 旧链接仍可恢复原草稿，后续发送统一在回答页完成。
onLoad(options => {
  const query = new URLSearchParams()
  for (const key of ['user_id', 'draft_id', 'question_id', 'event_id']) {
    if (options?.[key]) query.set(key, options[key])
  }
  destination.value = '/pages/discover/icebreaker/voice?' + query.toString()
})
onReady(async () => {
  try { await replace_route(destination.value) }
  catch (cause) { error.value = cause.message }
})
</script>

<template>
  <SecondaryPageFrame><FeedbackToast v-if="error" :message="error" @dismiss="error = ''" /></SecondaryPageFrame>
</template>
