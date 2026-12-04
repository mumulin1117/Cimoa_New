<script setup>
import { auth_message } from '@/utils/authFeedback.js'
import { ref } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { auth_destination } from '@/utils/authNavigation.js'
import { replace_route } from '@/utils/routeTransition.js'
import CimoaBrand from '@/components/CimoaBrand.vue'
import AuthPageFrame from '@/components/AuthPageFrame.vue'
const error = ref('')
onLoad(async options => {
  const target = { login: '/pages/auth/login', signup: '/pages/auth/age', legalTerms: '/pages/legal/terms', legalPrivacy: '/pages/legal/privacy' }[options?.view] || '/pages/auth/welcome'
  try { await replace_route(auth_destination(target)) } catch (cause) { error.value = cause.message }
})
</script>
<template><AuthPageFrame @back="replace_route('/pages/auth/welcome')"><template #title><CimoaBrand /></template><text v-if="error" role="alert">{{ auth_message(error) }}</text></AuthPageFrame></template>
