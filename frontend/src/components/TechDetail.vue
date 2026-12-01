<script setup lang="ts">
import { computed } from 'vue'
import type { Tech } from '@/api/types'
import AppButton from '@/components/AppButton.vue'
import ExternalLink from '@/components/ExternalLink.vue'
import FabricProbeView from '@/components/FabricProbeView.vue'
import SpecLabel from '@/components/SpecLabel.vue'
import SwatchView from '@/components/SwatchView.vue'
import TechMark from '@/components/TechMark.vue'
import { isNeedKey, pad2 } from '@/composables/site'
import { useI18n } from '@/i18n'

const props = defineProps<{ tech: Tech; number: number }>()
const { t, to } = useI18n()

const needLabels = computed(() =>
  props.tech.needs.map((need) => (isNeedKey(need) ? t.value.needs[need] : need)),
)

const genderLabels = computed(() => props.tech.genders.map((g) => t.value.gender[g]).join(', '))

const firstFit = computed(() => props.tech.fits[0] ?? '')
// Size asks for a gender first (FR-146), so the link carries the tech's first one
const sizeLink = computed(() => ({
  path: to('/size'),
  query: {
    g: props.tech.genders[0],
    tech: props.tech.key,
    ...(firstFit.value ? { fit: firstFit.value } : {}),
  },
}))
</script>

<template>
  <article>
    <div class="flex items-start justify-between gap-2">
      <p class="index-numeral hidden lg:block" aria-hidden="true">{{ pad2(number) }}</p>
      <SpecLabel :class="{ 'text-signal': tech.on_rack }">
        {{ tech.on_rack ? t.tech.onRack : t.tech.notYet }}
      </SpecLabel>
    </div>

    <h2 class="mt-2 text-h2">
      <TechMark :tech-key="tech.key" :name="tech.name" size="title" />
    </h2>

    <!-- Remounted per tech, so weave plays the Re-weave whenever the tech changes -->
    <figure class="mt-2" data-swatch-host>
      <span class="block h-[96px] border border-line">
        <SwatchView :tech="tech" weave />
      </span>
      <figcaption class="spec-label mt-1">{{ t.probe.label }}</figcaption>
    </figure>
    <p class="mt-1 text-h3">{{ tech.tagline }}</p>

    <dl class="mt-3 grid grid-cols-2 gap-2 border-y border-line py-2">
      <div>
        <dt class="spec-label">{{ t.tech.family }}</dt>
        <dd>{{ tech.family }}</dd>
      </div>
      <div>
        <dt class="spec-label">{{ t.tech.generation }}</dt>
        <dd>{{ tech.generation }}</dd>
      </div>
      <div>
        <dt class="spec-label">{{ t.tech.forNeeds }}</dt>
        <dd>{{ needLabels.join(', ') }}</dd>
      </div>
      <div>
        <dt class="spec-label">{{ t.tech.character }}</dt>
        <dd>{{ tech.sub }}</dd>
      </div>
      <div>
        <dt class="spec-label">{{ t.gender.label }}</dt>
        <dd>{{ genderLabels }}</dd>
      </div>
    </dl>

    <p class="mt-3 max-w-[60ch] text-muted">{{ tech.description }}</p>

    <ul class="mt-3 flex flex-wrap gap-1" :aria-label="t.tech.features">
      <li v-for="chip in tech.chips" :key="chip" class="border border-line px-1 py-0.5">
        {{ chip }}
      </li>
    </ul>

    <div class="mt-3">
      <p class="spec-label">{{ t.tech.fits }}</p>
      <p class="mt-1">{{ tech.fits.length > 0 ? tech.fits.join(', ') : t.tech.noFit }}</p>
    </div>

    <FabricProbeView :needs="tech.needs" />

    <!-- One link per cut, or one for a tech without cuts, on the channel the API chose (FR-153) -->
    <div v-if="tech.links.length > 0" class="mt-4">
      <p class="spec-label">{{ t.tech.buyTitle }}</p>
      <ul class="mt-1 flex flex-wrap gap-x-3">
        <li v-for="link in tech.links" :key="link.fit ?? ''">
          <ExternalLink
            :href="link.url"
            :label="
              link.fit ? t.tech.buyLabel(tech.name, link.fit, t.store[link.channel]) : undefined
            "
            class="tap inline-flex items-center text-link"
          >
            {{ link.fit ?? t.buy[link.channel] }}
          </ExternalLink>
        </li>
      </ul>
    </div>

    <div class="mt-4 flex flex-wrap gap-2">
      <AppButton :to="sizeLink" variant="secondary">
        {{ t.tech.sizeCta(tech.name, firstFit) }}
      </AppButton>
    </div>
  </article>
</template>

<style scoped>
.index-numeral {
  font-size: var(--text-h1);
  line-height: 1;
  color: transparent;
  -webkit-text-stroke: 1px var(--fg);
}
</style>
