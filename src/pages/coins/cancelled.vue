<script setup>
import { get_locale } from '@/i18n/index.js'

import { computed, ref } from 'vue'
import { onHide, onLoad } from '@dcloudio/uni-app'
import { use_app_store } from '@/stores/store.js'
import { use_account_scope } from '@/composables/useAccountScope.js'
import SecondaryPageFrame from '@/components/SecondaryPageFrame.vue'
import SourceIcon from '@/components/SourceIcon.vue'
import { COIN_ROUTES } from '@/utils/coinNavigation.js'
import { coin_center_route } from '@/utils/coinReturnContext.js'

const store = use_app_store(), frame = ref(null), request_id = ref(''), navigating = ref(false), error = ref('')
const account_id = store.session.account_id
onLoad(options => { request_id.value = String(options?.purchase_request_id || '') })
const request = computed(() => store.purchase_by_id(request_id.value))
const pack = computed(() => store.coin_package_by_id(request.value?.package_id))
const account_scope = use_account_scope(store)
const access_error = computed(() => store.hydration_status !== 'ready'
  ? 'Your purchase details are unavailable. Please return and retry.'
  : !store.session.is_authenticated || store.session.account_id !== account_id || !account_scope.is_current()
    ? 'Your session has ended or the account changed. Return to account entry.'
    : !request_id.value || !request.value
      ? 'This purchase request is unavailable. No balance change was made.'
      : request.value.status !== 'cancelled'
        ? 'This purchase request is not cancelled. No balance change was made.'
        : !pack.value
          ? 'The package for this purchase is unavailable. No balance change was made.'
          : '')

const navigate_store = async use_back => {
  if (navigating.value) return
  navigating.value = true; error.value = ''
  try {
    await frame.value.navigate_back(coin_center_route(store, request.value?.return_context_id))
  } catch (cause) { error.value = cause.message }
  finally { navigating.value = false }
}
onHide(() => { navigating.value = false })
</script>

<template>
  <SecondaryPageFrame ref="frame" class="coin-cancelled-page">
    <template #header>
      <view class="cancelled-header">
        <view class="cancelled-back" role="button" aria-label="Close" :aria-disabled="navigating" data-interaction="coinCancelled.goBack.click.1" @click="navigate_store(true)"><SourceIcon name="back" /></view>
        <text>Coins</text>
      </view>
      <FeedbackToast v-if="error" :message="error" @dismiss="error = String()" />
    </template>

    <view class="cancelled-content">
      <view v-if="access_error" class="cancelled-access" role="alert">{{ access_error }}</view>
      <template v-else>
        <view class="cancelled-icon"><SourceIcon name="blocked" /></view>
        <text class="cancelled-title">{{ request.phase === 'abandoned' ? 'Request released' : 'Purchase cancelled' }}</text>
        <text class="cancelled-copy">{{ request.phase === 'abandoned' ? 'The interrupted request was released. The original Apple purchase may still complete; any verified coins will be added to the account that started it.' : 'No coins were added and your balance is unchanged.' }}</text>
        <view class="cancelled-reference">
          <text>{{ (request.coins || pack.coins).toLocaleString(get_locale()) }} Coins · {{ request.display_price || 'Price unavailable' }}</text>
          <text>Cancelled request {{ request.request_id }}</text>
        </view>
      </template>
    </view>

    <template #footer>
      <view v-if="!access_error" class="cancelled-footer">
        <view class="cancelled-primary" role="button" :aria-disabled="navigating" data-interaction="coinCancelled.backToStore.click.1" @click="navigate_store(false)">Back to Coin Store</view>
        <view class="cancelled-close" role="button" :aria-disabled="navigating" data-interaction="coinCancelled.goBack.click.1" @click="navigate_store(true)">Close</view>
      </view>
    </template>
  </SecondaryPageFrame>
</template>

<style scoped>
.cancelled-header { position: relative; display: flex; align-items: center; height: 91.603rpx; margin: 7.634rpx 38.168rpx 22.901rpx; }
.cancelled-back {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 87.786rpx;
  height: 87.786rpx;
  padding: 22.901rpx;
  border-radius: 43.893rpx;
  background: var(--cimoa-surface-card);
  box-shadow: var(--cimoa-shadow-header);
  cursor: pointer;
}
.cancelled-header > text {
  position: absolute;
  inset: 0 110.687rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--app-navigation-title-size);
  font-weight: 800;
  letter-spacing: -0.01em;
  pointer-events: none;
  line-height: 1.15;
}
.cancelled-error {
  display: block;
  margin: -7.634rpx 38.168rpx 19.084rpx;
  color: var(--cimoa-status-danger);
  font-size: 34rpx;
  line-height: 1.4;
  overflow-wrap: anywhere;
}
.cancelled-content {
  display: flex;
  min-height: 100%;
  padding: 99.237rpx 49.618rpx 76.336rpx;
  flex-direction: column;
  align-items: center;
  text-align: center;
}
.cancelled-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 175.572rpx;
  height: 175.572rpx;
  padding: 43.893rpx;
  border-radius: 87.786rpx;
  color: var(--cimoa-text-secondary);
  background: var(--cimoa-surface-card);
  box-shadow: var(--cimoa-shadow-card);
}
.cancelled-title { margin-top: 45.802rpx; font-size: 56rpx; line-height: 1.15; font-weight: 800; letter-spacing: -0.01em; }
.cancelled-copy { margin-top: 22.901rpx; max-width: 572.519rpx; color: var(--cimoa-text-secondary); font-size: 34rpx; line-height: 1.5; }
.cancelled-reference {
  display: flex;
  width: 100%;
  margin-top: 45.802rpx;
  padding: 30.534rpx;
  flex-direction: column;
  gap: 9.542rpx;
  border-radius: 38.168rpx;
  background: var(--cimoa-surface-card);
  box-shadow: var(--cimoa-shadow-card);
  text-align: left;
}
.cancelled-reference > text:first-child { font-size: 34rpx; font-weight: 600; }
.cancelled-reference > text:last-child { color: var(--cimoa-text-auth-placeholder); font-size: 34rpx; line-height: 1.4; overflow-wrap: anywhere; }
.cancelled-access {
  width: 100%;
  padding: 34.351rpx;
  border-radius: 32rpx;
  color: var(--cimoa-status-danger);
  background: var(--cimoa-surface-card);
  box-shadow: var(--cimoa-shadow-card);
  font-size: 34rpx;
  line-height: 1.45;
  text-align: left;
}
.cancelled-footer { display: flex; flex: none; padding: 19.084rpx 38.168rpx 30.534rpx; flex-direction: column; gap: 15.267rpx; }
.cancelled-primary, .cancelled-close {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  border-radius: 53.435rpx;
  font-size: 34rpx;
  font-weight: 600;
  cursor: pointer;
}
.cancelled-primary { height: 100rpx; color: var(--cimoa-text-inverse); background: var(--cimoa-gradient-primary); box-shadow: var(--cimoa-shadow-auth-action); }
.cancelled-close { height: 76.336rpx; color: var(--cimoa-text-secondary); font-weight: 600; }
</style>
