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
import TechMark from '@/components/TechMark.vue'
import { GENDERS, pad2, SHOPEE_URL, techLink } from '@/composables/site'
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
const genderLabels = (genders: Gender[]) => genders.map((g) => t.value.gender[g]).join(', ')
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
const unlinked = (tech: Tech) => tech.fits.filter((fit) => !techLink(tech, fit))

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

    <section aria-labelledby="core-title" class="mt-6">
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
          <h3 :id="`core-${group.gender}`" class="text-h3">{{ t.product.groups[group.gender] }}</h3>
          <ul class="mt-2 grid gap-3 md:grid-cols-2 xl:grid-cols-3" data-testid="tech-list">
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
                  sizes="(min-width: 80rem) 30vw, (min-width: 48rem) 45vw, 100vw"
                  :width="photoOf.get(tech.key)!.image.width"
                  :height="photoOf.get(tech.key)!.image.height"
                  :alt="photoOf.get(tech.key)!.alt"
                  loading="lazy"
                  decoding="async"
                  class="tech-card-photo"
                />
                <div class="p-2 md:p-3">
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
                    <!-- The card summary keeps the top figure only (FR-174) -->
                    <TechFigures :tech="tech" :limit="1" class="mt-2" />

                    <template v-if="tech.fits.length > 0">
                      <p class="spec-label mt-2">{{ t.product.cuts }}</p>
                      <ul class="mt-1 flex flex-wrap gap-1">
                        <li v-for="fit in tech.fits" :key="fit" class="chip">{{ fit }}</li>
                      </ul>
                    </template>
                    <p v-else class="mt-2 text-muted">{{ t.product.noCut }}</p>

                    <!-- One button per cut with a link, or one for a tech without cuts (FR-153) -->
                    <div class="mt-2 flex flex-col gap-1 sm:flex-row sm:flex-wrap">
                      <template v-for="link in tech.links" :key="link.fit ?? ''">
                        <ExternalLink
                          v-if="
                            link.fit === null
                              ? tech.fits.length === 0
                              : tech.fits.includes(link.fit)
                          "
                          :href="link.url"
                          :label="
                            t.product.buyLabel(
                              t.buy[link.channel],
                              link.fit ? `${link.fit} ${tech.name}` : tech.name,
                            )
                          "
                          class="btn btn-secondary"
                        >
                          {{
                            link.fit
                              ? t.product.buyLabel(t.buy[link.channel], link.fit)
                              : t.buy[link.channel]
                          }}
                        </ExternalLink>
                      </template>
                    </div>
                    <!-- A cut without a link stays named, so no cut disappears from view -->
                    <p v-if="unlinked(tech).length > 0" class="mt-1 text-muted">
                      {{ t.product.noLinkFor(unlinked(tech).join(', ')) }}
                    </p>
                    <p v-else-if="tech.links.length === 0" class="mt-1 text-muted">
                      {{ t.product.noLink }}
                    </p>

                    <RouterLink :to="`${to('/teknologi')}#lab-${tech.key}`" class="text-link mt-1">
                      {{ t.product.detail(tech.name) }}
                    </RouterLink>
                  </template>
                </div>
              </article>
            </li>
          </ul>
        </section>
      </template>
    </section>

    <section aria-labelledby="graphic-title" class="mt-8">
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
      <ul v-else class="mt-3 grid border-t border-line md:grid-cols-2 md:gap-x-6">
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
              class="btn btn-secondary"
            >
              {{ t.buy[collab.channel] }}
            </ExternalLink>
            <span v-else class="text-muted">{{ t.product.noLink }}</span>
          </article>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
/* The thin tech-color line on top ties the card to its logo (FR-178, FR-181a) */
.tech-card {
  --tech: var(--tech-light, var(--line-strong));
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

.chip {
  padding: 4px 12px;
  border-radius: var(--radius-control);
  background: var(--raised);
}
</style>
