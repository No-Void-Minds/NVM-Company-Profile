<script setup lang="ts">
import { computed } from 'vue'
import type { Tech } from '@/api/types'
import AppButton from '@/components/AppButton.vue'
import ExternalLink from '@/components/ExternalLink.vue'
import ScoreTable from '@/components/ScoreTable.vue'
import SpecLabel from '@/components/SpecLabel.vue'
import TechFigures from '@/components/TechFigures.vue'
import TechMark from '@/components/TechMark.vue'
import { pad2 } from '@/composables/site'
import { useI18n } from '@/i18n'

const props = defineProps<{ tech: Tech; number: number }>()
const { t, to } = useI18n()

const proposal = computed(() => props.tech.status === 'usulan')
const genderLabels = computed(() => props.tech.genders.map((g) => t.value.gender[g]).join(', '))
// Spec rows without data stay out (FR-174)
const specs = computed(() =>
  [
    { label: t.value.tech.material, value: props.tech.material },
    { label: t.value.tech.weight, value: props.tech.weight },
    { label: t.value.tech.cuts, value: props.tech.cuts.join(', ') },
    { label: t.value.gender.label, value: genderLabels.value },
  ].filter((row) => row.value),
)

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
  <!-- Order of the store's detail card (FR-174) -->
  <article>
    <div class="flex items-start justify-between gap-2">
      <p class="index-numeral hidden lg:block" aria-hidden="true">{{ pad2(number) }}</p>
      <SpecLabel v-if="!proposal" :class="{ 'text-signal': tech.on_rack }">
        {{ tech.on_rack ? t.tech.onRack : t.tech.notYet }}
      </SpecLabel>
    </div>

    <p v-if="tech.badge && !proposal" class="spec-label mt-2">{{ tech.badge }}</p>
    <h2 class="mt-1 text-h2">
      <TechMark :tech="tech" size="title" />
    </h2>

    <p v-if="proposal" class="mt-2 text-muted">{{ t.tech.proposal }}</p>

    <template v-else>
      <p v-if="tech.tagline" class="mt-3 text-h3">{{ tech.tagline }}</p>
      <p v-if="tech.technology_label" class="mt-1">
        {{ t.tech.engineered(tech.technology_label) }}
        <template v-if="tech.partner"> <br />{{ t.tech.coEngineered(tech.partner) }} </template>
      </p>

      <p v-if="tech.description" class="mt-3 max-w-[60ch] text-muted">{{ tech.description }}</p>

      <TechFigures :tech="tech" class="mt-3" />

      <ScoreTable :tech="tech" class="mt-3" />

      <section v-if="tech.features.length > 0" class="mt-3" :aria-label="t.tech.features">
        <p class="spec-label">{{ t.tech.features }}</p>
        <ul class="mt-1 grid gap-1">
          <li v-for="feature in tech.features" :key="feature.name">
            <span class="font-bold">{{ feature.name }}</span>
            <span v-if="feature.note" class="text-muted">. {{ feature.note }}</span>
          </li>
        </ul>
      </section>

      <section v-if="tech.structure.length > 0" class="mt-3" :aria-label="t.tech.structure">
        <p class="spec-label">{{ t.tech.structure }}</p>
        <ol class="mt-1 grid gap-1">
          <li v-for="(layer, index) in tech.structure" :key="layer.layer" class="flex gap-1">
            <span class="spec-label" aria-hidden="true">{{ pad2(index + 1) }}</span>
            <span>
              <span class="font-bold">{{ layer.layer }}</span>
              <span v-if="layer.note" class="text-muted">. {{ layer.note }}</span>
            </span>
          </li>
        </ol>
      </section>

      <dl v-if="specs.length > 0" class="mt-3 grid grid-cols-2 gap-2 border-y border-line py-2">
        <div v-for="row in specs" :key="row.label">
          <dt class="spec-label">{{ row.label }}</dt>
          <dd>{{ row.value }}</dd>
        </div>
      </dl>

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
    </template>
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
