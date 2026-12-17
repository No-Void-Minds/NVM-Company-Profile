<script setup lang="ts">
import { computed, nextTick, watch } from 'vue'
import { useRoute } from 'vue-router'
import { api } from '@/api/client'
import type { Channel, Gender, GalleryItem, Tech } from '@/api/types'
import AppButton from '@/components/AppButton.vue'
import ExternalLink from '@/components/ExternalLink.vue'
import SectionHeading from '@/components/SectionHeading.vue'
import StateEmpty from '@/components/state/StateEmpty.vue'
import StateError from '@/components/state/StateError.vue'
import StateLoading from '@/components/state/StateLoading.vue'
import TechFigures from '@/components/TechFigures.vue'
import TechIndex from '@/components/TechIndex.vue'
import ScoreTable from '@/components/ScoreTable.vue'
import TechBuy from '@/components/TechBuy.vue'
import TechMark from '@/components/TechMark.vue'
import { GENDERS, pad2, SHOPEE_URL } from '@/composables/site'
import { useAsync } from '@/composables/useAsync'
import { useI18n } from '@/i18n'

const route = useRoute()
const { lang, t, to } = useI18n()
const techs = useAsync(() => api.techs(lang.value))
const collabs = useAsync(() => api.collabs())
// Photos are optional (FR-182a), so a failed load only leaves the cards without one
const photos = useAsync(() => api.gallery(lang.value).catch(() => [] as GalleryItem[]))
watch(lang, () => {
  void techs.run()
  void collabs.run()
  void photos.run()
})

const list = computed(() => techs.data.value ?? [])
const genderLabels = (genders: Gender[]) =>
  genders.map((g) => t.value.product.genders[g]).join(', ')
// One highlight per card: the top figure, else the scores, else up to three feature names
const hasFigure = (tech: Tech) => Boolean(tech.metric_comparator) && tech.metrics.length > 0
const hasScores = (tech: Tech) => Boolean(tech.score_comparator) && tech.scores.length > 0
// Same numbering as the Teknologi index, which lists the same API order
const numberOf = computed(() => new Map(list.value.map((tech, index) => [tech.key, index + 1])))

// A tech made for both genders shows in both groups. Only its first card carries the id that
// the jump index and old ?tech= links point at.
const groups = computed(() =>
  GENDERS.map((gender) => ({
    gender,
    techs: list.value.filter((tech) => tech.genders.includes(gender)),
  })).filter((group) => group.techs.length > 0),
)
const anchors = (tech: Tech, gender: Gender) =>
  GENDERS.find((g) => tech.genders.includes(g)) === gender

// First gallery photo whose category is the tech key, in any letter case (FR-182a)
const photoOf = computed(() => {
  const map = new Map<string, GalleryItem>()
  for (const item of photos.data.value ?? []) {
    const key = item.category.toLowerCase()
    if (!map.has(key)) map.set(key, item)
  }
  return map
})

// Cards wait for the photos too, so a photo never pushes a card down after it shows
const techsLoading = computed(() => techs.loading.value || photos.loading.value)

// The store named in the lead follows the links the API returned (FR-154)
const storeChannel = computed<Channel>(() =>
  list.value.some((tech) => tech.links.some((link) => link.channel === 'shopify')) ||
  (collabs.data.value ?? []).some((collab) => collab.channel === 'shopify')
    ? 'shopify'
    : 'shopee',
)

// A link from the old picker (?tech=aezy) lands on that item once the lists show. The other
// picker keys (g, line, cut) are ignored. The query is only read here, never rendered, so the
// prerendered page and the first client render stay the same.
const loaded = computed(() => !techsLoading.value && !collabs.loading.value)
const stop = watch(loaded, async (ready) => {
  const key = route.query.tech
  if (!ready || typeof key !== 'string') return
  stop()
  await nextTick()
  document.getElementById(`produk-${key}`)?.scrollIntoView({ block: 'start' })
})
</script>

<template>
  <div class="wrap section">
    <SectionHeading
      level="h1"
      :number="t.product.number"
      :title="t.product.title"
      :lead="t.product.lead(t.store[storeChannel])"
    />

    <!-- Present while loading too, so its fixed height is reserved and nothing below moves -->
    <TechIndex
      v-if="techsLoading || list.length > 0"
      :techs="list"
      target="produk"
      :label="t.product.jump"
      class="mt-4 border-y border-line"
    />

    <!-- From 1280px Graphic is a narrow column beside Core, below it it follows Core -->
    <div class="produk-layout mt-6">
      <section aria-labelledby="core-title">
        <h2 id="core-title" class="text-h2">Core</h2>
        <p class="mt-1 max-w-[56ch] text-muted">{{ t.product.lines.core }}</p>

        <StateLoading
          v-if="techsLoading"
          :label="t.product.techLoading"
          height="400px"
          class="mt-3"
        />
        <StateError
          v-else-if="techs.error.value"
          :message="techs.error.value"
          class="mt-3"
          @retry="techs.run"
        />
        <StateEmpty
          v-else-if="list.length === 0"
          :title="t.product.techEmpty"
          :message="t.state.shopFallback"
          class="mt-3"
        >
          <AppButton variant="secondary" :href="SHOPEE_URL">{{ t.layout.shop }}</AppButton>
        </StateEmpty>

        <template v-else>
          <section
            v-for="group in groups"
            :key="group.gender"
            :aria-labelledby="`core-${group.gender}`"
            class="mt-4"
            :data-group="group.gender"
          >
            <h3 :id="`core-${group.gender}`" class="text-h3">
              {{ t.product.groups[group.gender] }}
            </h3>
            <ul class="card-grid mt-2 grid gap-3" data-testid="tech-list">
              <li v-for="tech in group.techs" :key="tech.key">
                <article
                  :id="anchors(tech, group.gender) ? `produk-${tech.key}` : undefined"
                  :aria-labelledby="`produk-${group.gender}-${tech.key}-name`"
                  class="tech-card"
                  :style="{ '--tech-light': tech.color_light, '--tech-dark': tech.color_dark }"
                >
                  <img
                    v-if="photoOf.get(tech.key)"
                    :src="photoOf.get(tech.key)!.image.src"
                    :srcset="photoOf.get(tech.key)!.image.srcset"
                    sizes="(min-width: 48rem) 400px, 100vw"
                    :width="photoOf.get(tech.key)!.image.width"
                    :height="photoOf.get(tech.key)!.image.height"
                    :alt="photoOf.get(tech.key)!.alt"
                    loading="lazy"
                    decoding="async"
                    class="tech-card-photo"
                  />
                  <div class="flex flex-1 flex-col p-2 md:p-3">
                    <div class="flex flex-wrap items-baseline justify-between gap-x-2">
                      <p class="spec-label">
                        <span aria-hidden="true">{{ pad2(numberOf.get(tech.key) ?? 0) }}</span>
                        <template v-if="tech.badge && tech.status !== 'usulan'">
                          <span aria-hidden="true"> / </span>{{ tech.badge }}
                        </template>
                      </p>
                      <span class="spec-label" data-gender>{{ genderLabels(tech.genders) }}</span>
                    </div>
                    <h4 :id="`produk-${group.gender}-${tech.key}-name`" class="mt-1 text-h3">
                      <TechMark :tech="tech" />
                    </h4>

                    <!-- A proposed system shows only its mark and one sentence (FR-173) -->
                    <p v-if="tech.status === 'usulan'" class="mt-1 text-muted">
                      {{ t.tech.proposal }}
                    </p>
                    <template v-else>
                      <p v-if="tech.tagline" class="mt-1">{{ tech.tagline }}</p>
                      <!-- The short summary in full; the long description stays on Teknologi -->
                      <p v-if="tech.summary" class="mt-1 text-muted">{{ tech.summary }}</p>
                      <!-- The card summary keeps the top figure only (FR-174) -->
                      <TechFigures v-if="hasFigure(tech)" :tech="tech" :limit="1" class="mt-2" />
                      <ScoreTable v-else-if="hasScores(tech)" :tech="tech" class="mt-2" />
                      <ul
                        v-else-if="tech.features.length > 0"
                        class="mt-2 list-disc pl-3"
                        :aria-label="t.tech.features"
                      >
                        <li v-for="feature in tech.features.slice(0, 3)" :key="feature.name">
                          {{ feature.name }}
                        </li>
                      </ul>

                      <!-- Pushed to the card bottom, so buy buttons line up across a row -->
                      <div class="mt-auto pt-1">
                        <TechBuy :tech="tech" :id-prefix="`produk-${group.gender}-${tech.key}`" />
                        <RouterLink
                          :to="`${to('/teknologi')}#lab-${tech.key}`"
                          class="text-link mt-1"
                        >
                          {{ t.product.detail(tech.name) }}
                        </RouterLink>
                      </div>
                    </template>
                  </div>
                </article>
              </li>
            </ul>
          </section>
        </template>
      </section>

      <!-- Focusable, so a keyboard can scroll the column when no collab has a link yet -->
      <section aria-labelledby="graphic-title" class="produk-graphic" tabindex="0">
        <h2 id="graphic-title" class="text-h2">Graphic</h2>
        <p class="mt-1 max-w-[56ch] text-muted">{{ t.product.lines.graphic }}</p>

        <StateLoading
          v-if="collabs.loading.value"
          :label="t.product.collabLoading"
          height="400px"
          class="mt-3"
        />
        <StateError
          v-else-if="collabs.error.value"
          :message="collabs.error.value"
          class="mt-3"
          @retry="collabs.run"
        />
        <StateEmpty
          v-else-if="(collabs.data.value ?? []).length === 0"
          :title="t.product.collabEmpty"
          :message="t.state.shopFallback"
          class="mt-3"
        >
          <AppButton variant="secondary" :href="SHOPEE_URL">{{ t.layout.shop }}</AppButton>
        </StateEmpty>
        <!-- Name and link only, never a character image (licensed artwork) -->
        <ul v-else class="collab-list mt-3 grid border-t border-line">
          <li v-for="collab in collabs.data.value" :key="collab.key" class="border-b border-line">
            <article
              :id="`produk-${collab.key}`"
              :aria-labelledby="`produk-${collab.key}-name`"
              class="flex min-h-[64px] flex-wrap items-center justify-between gap-2 py-1"
            >
              <div>
                <h3 :id="`produk-${collab.key}-name`">{{ collab.name }}</h3>
                <span class="spec-label" data-gender>{{ genderLabels(collab.genders) }}</span>
              </div>
              <span v-if="!collab.available" class="spec-label">{{ t.product.comingSoon }}</span>
              <ExternalLink
                v-else-if="collab.url && collab.channel"
                :href="collab.url"
                :label="t.product.buyLabel(t.buy[collab.channel], collab.name)"
                class="btn btn-solid btn-compact"
              >
                {{ t.buy[collab.channel] }}
              </ExternalLink>
              <span v-else class="text-muted">{{ t.product.noLink }}</span>
            </article>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>

<style scoped>
/* The thin tech-color line on top ties the card to its logo (FR-178, FR-181a) */
.tech-card {
  --tech: var(--tech-light, var(--line-strong));
  display: flex;
  flex-direction: column;
  height: 100%;
  border: 1px solid var(--line);
  border-top: 4px solid var(--tech);
  background: var(--surface);
}

:root[data-theme='dark'] .tech-card {
  --tech: var(--tech-dark, var(--line-strong));
}

/* Fixed ratio, so every photo takes the same room whatever its source size */
.tech-card-photo {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 4 / 3;
  object-fit: cover;
}

@media (min-width: 48rem) {
  .collab-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: 48px;
  }
}

.produk-graphic {
  margin-top: 64px;
}

/* Graphic stays in view below the fixed header while Core scrolls, and scrolls on its own
   when its list is taller than the screen */
@media (min-width: 80rem) {
  .produk-layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 360px;
    gap: 48px;
    align-items: start;
  }

  .produk-graphic {
    position: sticky;
    top: 96px;
    max-height: calc(100vh - 120px);
    margin-top: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  .collab-list {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
