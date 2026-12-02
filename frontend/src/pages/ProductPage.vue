<script setup lang="ts">
import { computed, nextTick, watch } from 'vue'
import { useRoute } from 'vue-router'
import { api } from '@/api/client'
import type { Channel, Gender } from '@/api/types'
import AppButton from '@/components/AppButton.vue'
import ExternalLink from '@/components/ExternalLink.vue'
import SectionHeading from '@/components/SectionHeading.vue'
import StateEmpty from '@/components/state/StateEmpty.vue'
import StateError from '@/components/state/StateError.vue'
import StateLoading from '@/components/state/StateLoading.vue'
import SwatchView from '@/components/SwatchView.vue'
import TechFigures from '@/components/TechFigures.vue'
import TechMark from '@/components/TechMark.vue'
import { SHOPEE_URL, techLink } from '@/composables/site'
import { useAsync } from '@/composables/useAsync'
import { useI18n } from '@/i18n'

const route = useRoute()
const { lang, t, to } = useI18n()
const techs = useAsync(() => api.techs(lang.value))
const collabs = useAsync(() => api.collabs())
watch(lang, () => {
  void techs.run()
  void collabs.run()
})

const genderLabels = (genders: Gender[]) => genders.map((g) => t.value.gender[g]).join(', ')

// The store named in the lead follows the links the API returned (FR-154)
const storeChannel = computed<Channel>(() =>
  (techs.data.value ?? []).some((tech) => tech.links.some((link) => link.channel === 'shopify')) ||
  (collabs.data.value ?? []).some((collab) => collab.channel === 'shopify')
    ? 'shopify'
    : 'shopee',
)

// A link from the old picker (?tech=aezy) lands on that item once the lists show. The other
// picker keys (g, line, cut) are ignored. The query is only read here, never rendered, so the
// prerendered page and the first client render stay the same.
const loaded = computed(() => !techs.loading.value && !collabs.loading.value)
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

    <div class="mt-6 grid gap-8 xl:grid-cols-[minmax(0,5fr)_minmax(0,2fr)] xl:gap-6">
      <section aria-labelledby="core-title">
        <h2 id="core-title" class="text-h2">Core</h2>
        <p class="mt-1 max-w-[56ch] text-muted">{{ t.product.lines.core }}</p>
        <p class="spec-label mt-1">{{ t.probe.label }}</p>

        <StateLoading
          v-if="techs.loading.value"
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
          v-else-if="(techs.data.value ?? []).length === 0"
          :title="t.product.techEmpty"
          :message="t.state.shopFallback"
          class="mt-3"
        >
          <AppButton variant="secondary" :href="SHOPEE_URL">{{ t.layout.shop }}</AppButton>
        </StateEmpty>
        <ul v-else class="mt-3 grid gap-3 md:grid-cols-2" data-testid="tech-list">
          <li v-for="tech in techs.data.value" :key="tech.key">
            <article
              :id="`produk-${tech.key}`"
              :aria-labelledby="`produk-${tech.key}-name`"
              class="h-full border border-line bg-surface p-2"
              data-swatch-host
            >
              <span class="block h-[48px] border border-line">
                <SwatchView :tech="tech" />
              </span>
              <p v-if="tech.badge && tech.status !== 'usulan'" class="spec-label mt-1">
                {{ tech.badge }}
              </p>
              <div class="mt-1 flex flex-wrap items-center justify-between gap-x-2">
                <h3 :id="`produk-${tech.key}-name`" class="text-h3">
                  <RouterLink :to="`${to('/teknologi')}#lab-${tech.key}`" class="text-link">
                    <TechMark :tech="tech" />
                  </RouterLink>
                </h3>
                <span class="spec-label" data-gender>{{ genderLabels(tech.genders) }}</span>
              </div>
              <!-- A proposed system shows only its mark and one sentence (FR-173) -->
              <p v-if="tech.status === 'usulan'" class="mt-1 text-muted">
                {{ t.tech.proposal }}
              </p>
              <template v-else>
                <p v-if="tech.tagline" class="text-muted">{{ tech.tagline }}</p>
                <!-- The card summary keeps the top figure only (FR-174) -->
                <TechFigures :tech="tech" :limit="1" class="mt-2" />

                <template v-if="tech.fits.length > 0">
                  <p class="spec-label mt-1">{{ t.product.cuts }}</p>
                  <ul class="mt-1 border-t border-line">
                    <li
                      v-for="fit in tech.fits"
                      :key="fit"
                      class="flex flex-wrap items-center justify-between gap-2 border-b border-line py-1"
                    >
                      <span>{{ fit }}</span>
                      <ExternalLink
                        v-if="techLink(tech, fit)"
                        :href="techLink(tech, fit)!.url"
                        :label="
                          t.product.buyLabel(
                            t.buy[techLink(tech, fit)!.channel],
                            `${fit} ${tech.name}`,
                          )
                        "
                        class="btn btn-secondary"
                      >
                        {{ t.buy[techLink(tech, fit)!.channel] }}
                      </ExternalLink>
                      <!-- A cut without a link stays listed, so no cut disappears from view -->
                      <span v-else class="text-muted">{{ t.product.noLink }}</span>
                    </li>
                  </ul>
                </template>
                <div
                  v-else
                  class="mt-1 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-1"
                >
                  <span class="text-muted">{{ t.product.noCut }}</span>
                  <ExternalLink
                    v-if="techLink(tech, null)"
                    :href="techLink(tech, null)!.url"
                    :label="t.product.buyLabel(t.buy[techLink(tech, null)!.channel], tech.name)"
                    class="btn btn-secondary"
                  >
                    {{ t.buy[techLink(tech, null)!.channel] }}
                  </ExternalLink>
                  <span v-else class="text-muted">{{ t.product.noLink }}</span>
                </div>
              </template>
            </article>
          </li>
        </ul>
      </section>

      <section aria-labelledby="graphic-title">
        <h2 id="graphic-title" class="text-h2">Graphic</h2>
        <p class="mt-1 text-muted">{{ t.product.lines.graphic }}</p>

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
        <ul v-else class="mt-3 border-t border-line">
          <li v-for="collab in collabs.data.value" :key="collab.key">
            <article
              :id="`produk-${collab.key}`"
              :aria-labelledby="`produk-${collab.key}-name`"
              class="flex min-h-[56px] flex-wrap items-center justify-between gap-2 border-b border-line py-1"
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
  </div>
</template>
