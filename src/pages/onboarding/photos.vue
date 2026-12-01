<script setup>
import { ref } from 'vue'
import { use_onboarding } from '@/composables/useOnboarding.js'
import OnboardingFrame from '@/components/OnboardingFrame.vue'
import CampusPhotosEditor from '@/components/CampusPhotosEditor.vue'
const frame = ref(null)
const { store, context, error, access_error, is_loading, back, recover, save } = use_onboarding('photos', frame)
</script>
<template>
  <OnboardingFrame ref="frame" step="photos" :busy="is_loading" :error="error" :access-error="access_error" :disabled="!store.current_user?.avatar_url || store.current_photos.length !== 3" interaction="obPhotos.goObAbout.click.1" back-interaction="obPhotos.goBack.click.1" @back="back" @recover="recover" @continue="save({})">
    <CampusPhotosEditor onboarding :account-id="context?.account_id" />
  </OnboardingFrame>
</template>
