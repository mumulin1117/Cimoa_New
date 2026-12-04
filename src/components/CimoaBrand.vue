<script setup>
import { getCurrentInstance, ref, watch, onMounted, onUnmounted } from 'vue'
import brand_logo from '../../Logo.png'
import { MOTION } from '@/config/navigation.js'
const props = defineProps({
  tagline: { type: String, default: '' },
  wordmark: Boolean,
  splash: Boolean,
  encounter: Boolean,
  active: { type: Boolean, default: true },
})
const gradient_id = `cimoa-brand-arc-${getCurrentInstance().uid}`
const arc = ref(null)
let motion_query
const sync_motion = () => {
  const svg = arc.value?.$el || arc.value
  if (!props.encounter || !svg) return
  if (props.active && !motion_query?.matches) svg.unpauseAnimations?.()
  else svg.pauseAnimations?.()
}
watch(() => props.active, sync_motion)
onMounted(() => {
  motion_query = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
  motion_query?.addEventListener?.('change', sync_motion)
  sync_motion()
})
onUnmounted(() => { (arc.value?.$el || arc.value)?.pauseAnimations?.(); motion_query?.removeEventListener?.('change', sync_motion) })
</script>
<template>
  <view class="brand" :class="{ 'brand--splash': splash, 'brand--wordmark': wordmark }">
    <template v-if="wordmark">
      <svg class="brand-arc" viewBox="0 0 58 16" fill="none" aria-hidden="true">
        <defs>
          <linearGradient :id="gradient_id" x1="0" y1="0" x2="58" y2="0" gradientUnits="userSpaceOnUse">
            <stop class="arc-start" />
            <stop class="arc-mid" offset="0.5" />
            <stop class="arc-end" offset="1" />
          </linearGradient>
        </defs>
        <path d="M3 14C3 7 11.5 2 29 2s26 5 26 12" :stroke="`url(#${gradient_id})`" stroke-width="4" stroke-linecap="round" />
      </svg>
      <text class="brand-name">Cimoa</text>
    </template>
    <view v-else class="brand-art">
      <image class="brand-logo" :src="brand_logo" mode="aspectFit" role="img" aria-label="Cimoa" />
      <svg v-if="encounter" ref="arc" class="splash-arc-lights" viewBox="0 0 58 16" aria-hidden="true">
        <circle class="splash-arc-particle splash-arc-particle--cyan" r="1.65" opacity="0"><animateMotion path="M3 14C3 7 11.5 2 29 2" :dur="`${MOTION.startup_arc}ms`" repeatCount="1" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines=".22 .65 .3 1" /><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.12;.8;1" :dur="`${MOTION.startup_arc}ms`" repeatCount="1" fill="freeze" /></circle>
        <circle class="splash-arc-particle splash-arc-particle--pink" r="1.65" opacity="0"><animateMotion path="M55 14C55 7 46.5 2 29 2" :dur="`${MOTION.startup_arc}ms`" repeatCount="1" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines=".22 .65 .3 1" /><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.12;.8;1" :dur="`${MOTION.startup_arc}ms`" repeatCount="1" fill="freeze" /></circle>
      </svg>
    </view>
    <text v-if="tagline && !splash" class="brand-tagline">{{ tagline }}</text>
  </view>
</template>
<style scoped>
.brand { display: flex; flex-direction: column; align-items: center; min-width: 0; gap: 6rpx; }
.brand--wordmark { gap: 3.817rpx; padding-top: 3.817rpx; }
.brand-arc { flex: none; width: 110.687rpx; height: 30.534rpx; }
.arc-start { stop-color: var(--cimoa-brand-cyan); }
.arc-mid { stop-color: var(--cimoa-brand-arc-mid); }
.arc-end { stop-color: var(--cimoa-brand-pink); }
.brand-name { font-size: 40rpx; font-weight: 700; letter-spacing: .30em; padding-left: .30em; }
.brand-art { position: relative; flex: none; width: var(--brand-logo-size, 88rpx); height: var(--brand-logo-size, 88rpx); }
.brand-logo { display: block; width: 100%; height: 100%; border-radius: 17.28%; overflow: hidden; }
.brand-tagline { font-size: 24rpx; color: var(--cimoa-text-tagline); letter-spacing: -.01em; text-align: center; line-height: 1.3; }
.brand--splash { --brand-logo-size: 154.58rpx; }
.splash-arc-lights { position: absolute; top: 0; left: 0; width: 100%; height: 28.15%; pointer-events: none; }
.splash-arc-particle--cyan { fill: var(--cimoa-brand-cyan); filter: drop-shadow(0 0 3.817rpx var(--cimoa-brand-cyan)); }
.splash-arc-particle--pink { fill: var(--cimoa-brand-pink); filter: drop-shadow(0 0 3.817rpx var(--cimoa-brand-pink)); }
@media (prefers-reduced-motion: reduce) {
  .splash-arc-lights { display: none; }
}
</style>
