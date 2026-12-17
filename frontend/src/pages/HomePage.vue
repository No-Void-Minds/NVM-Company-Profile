<script setup lang="ts">
import { useSystemCount } from '@/composables/useSystemCount'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { api } from '@/api/client'
import AppButton from '@/components/AppButton.vue'
import SectionHeading from '@/components/SectionHeading.vue'
import { useAsync } from '@/composables/useAsync'
import { useStore } from '@/composables/useStore'
import { formatDate, useI18n } from '@/i18n'
import { KnitField } from '@/motion/KnitField'

const { lang, t, to } = useI18n()
const hero = ref<HTMLElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
let field: KnitField | null = null

onMounted(() => {
  if (!hero.value || !canvas.value) return
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  try {
    field = new KnitField(canvas.value, hero.value, reduced)
    field.start()
  } catch {
    // Without a 2D canvas the hero stays plain text on the page background
    field = null
  }
})
onBeforeUnmount(() => field?.destroy())

// These two only decide whether a section exists, so a failure just hides it (FR-13).
const gallery = useAsync(() => api.gallery(lang.value).catch(() => []))
const testimonials = useAsync(() => api.testimonials().catch(() => []))

const galleryPreview = computed(() => (gallery.data.value ?? []).slice(0, 4))
const testimonialPreview = computed(() => (testimonials.data.value ?? []).slice(0, 3))

const SOURCE_LABEL = { shopee: 'Shopee', tiktok_shop: 'TikTok Shop' }
const systemCount = useSystemCount()
const { channel: storeChannel, url: storeUrl } = useStore()
</script>

<template>
  <section ref="hero" class="hero relative overflow-hidden border-b border-line">
    <canvas ref="canvas" aria-hidden="true" class="absolute inset-0 h-full w-full"></canvas>
    <div class="wrap pointer-events-none relative py-8 lg:py-12">
      <!-- Brand slogan, kept in English on both sites (FR-161) -->
      <h1 class="text-h1" :lang="lang === 'id' ? 'en' : undefined">Engineered to perfection.</h1>
      <p class="mt-3 max-w-[44ch] bg-bg text-h3">{{ t.home.lead }}</p>
      <div class="pointer-events-auto mt-4 flex flex-wrap gap-2">
        <AppButton :to="to('/teknologi')">{{ t.cta.seeSystems(systemCount) }}</AppButton>
        <AppButton variant="secondary" :href="storeUrl">{{ t.buy[storeChannel] }}</AppButton>
      </div>
    </div>
  </section>

  <section class="wrap section grid gap-6 lg:grid-cols-[3fr_2fr] lg:gap-12">
    <div>
      <SectionHeading :title="t.home.lineTitle" />
      <p class="mt-3 max-w-[56ch] text-muted">{{ t.home.lineBody }}</p>
      <AppButton :to="to('/produk')" variant="secondary" class="mt-4">
        {{ t.home.lineCta }}
      </AppButton>
    </div>
    <div class="border-t border-line pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
      <SectionHeading :title="t.home.b2bTitle" />
      <p class="mt-3 text-muted">{{ t.home.b2bBody }}</p>
      <AppButton :to="to('/b2b')" variant="secondary" class="mt-4">{{ t.home.b2bCta }}</AppButton>
    </div>
  </section>

  <template v-if="testimonialPreview.length > 0">
    <section class="wrap section">
      <SectionHeading :title="t.home.buyersTitle" />
      <ul class="mt-4 grid gap-4 lg:grid-cols-3">
        <li v-for="item in testimonialPreview" :key="item.id" class="border-t border-line pt-2">
          <p class="spec-label">
            {{ SOURCE_LABEL[item.source] }}, {{ formatDate(item.review_date, lang) }}
          </p>
          <p class="mt-1 line-clamp-5" :lang="item.lang">{{ item.transcript }}</p>
        </li>
      </ul>
      <AppButton :to="to('/testimoni')" variant="link" class="mt-3">
        {{ t.home.buyersCta }}
      </AppButton>
    </section>
  </template>

  <template v-if="galleryPreview.length > 0">
    <section class="wrap section">
      <SectionHeading :title="t.home.galleryTitle" />
      <ul class="mt-4 grid grid-cols-2 gap-2 lg:grid-cols-4">
        <li v-for="item in galleryPreview" :key="item.id">
          <img
            :src="item.image.src"
            :srcset="item.image.srcset"
            sizes="(min-width: 64rem) 25vw, 50vw"
            :width="item.image.width"
            :height="item.image.height"
            :alt="item.alt"
            loading="lazy"
            decoding="async"
            class="h-auto w-full"
          />
        </li>
      </ul>
      <AppButton :to="to('/galeri')" variant="link" class="mt-3">
        {{ t.home.galleryCta }}
      </AppButton>
    </section>
  </template>
</template>

<style scoped>
/* Vertical swipes must still scroll the page on touch screens */
.hero {
  touch-action: pan-y;
  min-height: min(80svh, 720px);
  display: flex;
  align-items: flex-end;
}

/* On a phone the field stays behind the text, but the next section starts in the first screen */
@media (max-width: 47.99rem) {
  .hero {
    min-height: min(60svh, 520px);
  }
}
</style>
