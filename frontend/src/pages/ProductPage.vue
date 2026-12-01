<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter, type LocationQuery } from 'vue-router'
import { api } from '@/api/client'
import type { Channel, Collab, Tech } from '@/api/types'
import ExternalLink from '@/components/ExternalLink.vue'
import SectionHeading from '@/components/SectionHeading.vue'
import StateEmpty from '@/components/state/StateEmpty.vue'
import StateError from '@/components/state/StateError.vue'
import StateLoading from '@/components/state/StateLoading.vue'
import SwatchView from '@/components/SwatchView.vue'
import {
  GENDERS,
  LEVELS,
  LINES,
  choose,
  isGender,
  readPick,
  toQuery,
  upTo,
  type Level,
} from '@/composables/productPicker'
import { handleize, pad2, techName } from '@/composables/site'
import { useAsync } from '@/composables/useAsync'
import { useI18n } from '@/i18n'

const route = useRoute()
const router = useRouter()
const { lang, t } = useI18n()

// The prerendered page has no query, so the first client render ignores it too (no hydration mismatch).
// Registered before useAsync, so the first fetch already sees the query.
const mounted = ref(false)
onMounted(() => (mounted.value = true))
const query = computed(() => (mounted.value ? route.query : ({} as LocationQuery)))

// Both lists follow the gender, so a shared link only offers what that gender has (FR-141)
const gender = computed(() => (isGender(query.value.g) ? query.value.g : undefined))
const techs = useAsync(() =>
  gender.value ? api.techs(lang.value, gender.value) : Promise.resolve([] as Tech[]),
)
const collabs = useAsync(() =>
  gender.value ? api.collabs(gender.value) : Promise.resolve([] as Collab[]),
)
watch([gender, lang], () => {
  void techs.run()
  void collabs.run()
})

const loaded = computed(() => !techs.loading.value && !collabs.loading.value)
const pick = computed(() =>
  readPick(
    query.value,
    loaded.value ? techs.data.value : null,
    loaded.value ? collabs.data.value : null,
  ),
)

// A broken or outdated link is cleaned to its last valid level without a new history entry
// Compared with the raw query, so a value that is invalid from the start (g=kids) is dropped too,
// and run again once the lists load, when a tech or cut can first be ruled out
watch([pick, loaded], ([next, ready]) => {
  const raw = LEVELS.filter((level) => query.value[level] !== undefined).map((level) => [
    level,
    query.value[level],
  ])
  if (ready && JSON.stringify(Object.entries(toQuery(next))) !== JSON.stringify(raw)) {
    void router.replace({ query: toQuery(next) })
  }
})

function go(level: Level, value: string) {
  const { next, push } = choose(pick.value, level, value)
  void (push ? router.push : router.replace)({ query: toQuery(next) })
}

function back(level: Level) {
  void router.replace({ query: toQuery(upTo(pick.value, level)) })
}

const selectedTech = computed(() =>
  pick.value.line === 'core'
    ? techs.data.value?.find((tech) => tech.key === pick.value.tech)
    : undefined,
)
const selectedCollab = computed(() =>
  pick.value.line === 'graphic'
    ? collabs.data.value?.find((collab) => collab.key === pick.value.tech)
    : undefined,
)

// The one row of choices: the first level still open, or the last one when all are set (FR-180)
const rowLevel = computed<Level>(() => {
  const p = pick.value
  if (!p.g) return 'g'
  if (!p.line) return 'line'
  if (!p.tech || p.line === 'graphic') return 'tech'
  return selectedTech.value && selectedTech.value.fits.length > 0 ? 'cut' : 'tech'
})

interface Option {
  value: string
  label: string
  note?: string
}

const options = computed<Option[]>(() => {
  switch (rowLevel.value) {
    case 'g':
      return GENDERS.map((g) => ({ value: g, label: t.value.gender[g] }))
    case 'line':
      return LINES.map((line) => ({
        value: line,
        label: line === 'core' ? 'Core' : 'Graphic',
        note: t.value.product.lines[line],
      }))
    case 'tech':
      return pick.value.line === 'core'
        ? (techs.data.value ?? []).map((tech) => ({ value: tech.key, label: techName(tech.name) }))
        : (collabs.data.value ?? []).map((collab) => ({ value: collab.key, label: collab.name }))
    default:
      return (selectedTech.value?.fits ?? []).map((fit) => ({ value: handleize(fit), label: fit }))
  }
})

const levelName = (level: Level) =>
  level === 'tech' && pick.value.line === 'graphic'
    ? t.value.product.levels.collab
    : t.value.product.levels[level]
const rowTitle = computed(() =>
  rowLevel.value === 'tech' && pick.value.line === 'graphic'
    ? t.value.product.choose.collab
    : t.value.product.choose[rowLevel.value],
)

// The levels already chosen, shown as a trail (FR-180)
const trail = computed(() => {
  const p = pick.value
  const steps: { level: Level; label: string }[] = []
  if (p.g) steps.push({ level: 'g', label: t.value.gender[p.g] })
  if (p.line) steps.push({ level: 'line', label: p.line === 'core' ? 'Core' : 'Graphic' })
  if (p.tech) {
    const name = selectedTech.value
      ? techName(selectedTech.value.name)
      : (selectedCollab.value?.name ?? p.tech)
    steps.push({ level: 'tech', label: name })
  }
  if (p.cut && selectedTech.value) {
    const fit = selectedTech.value.fits.find((item) => handleize(item) === p.cut)
    steps.push({ level: 'cut', label: fit ?? p.cut })
  }
  return steps
})

const listState = computed(() => {
  if (rowLevel.value !== 'tech') return 'ready'
  const list = pick.value.line === 'core' ? techs : collabs
  if (list.loading.value) return 'loading'
  if (list.error.value) return 'error'
  return (list.data.value ?? []).length === 0 ? 'empty' : 'ready'
})
const listError = computed(() => techs.error.value || collabs.error.value)
const retry = () => {
  void techs.run()
  void collabs.run()
}

// The store named in the lead follows the links the API returned (FR-154)
const storeChannel = computed<Channel>(() =>
  (techs.data.value ?? []).some((tech) => tech.links.some((link) => link.channel === 'shopify')) ||
  (collabs.data.value ?? []).some((collab) => collab.channel === 'shopify')
    ? 'shopify'
    : 'shopee',
)

function cutLink(tech: Tech, fit: string | null) {
  return tech.links.find((link) => link.fit === fit)
}

const otherTechs = computed(() =>
  (techs.data.value ?? []).filter((tech) => tech.key !== selectedTech.value?.key),
)
const otherCollabs = computed(() =>
  (collabs.data.value ?? []).filter((collab) => collab.key !== selectedCollab.value?.key),
)
</script>

<template>
  <div class="wrap section">
    <SectionHeading
      level="h1"
      :number="t.product.number"
      :title="t.product.title"
      :lead="t.product.lead(t.store[storeChannel])"
    />

    <nav v-if="trail.length > 0" :aria-label="t.product.trail" class="mt-6">
      <ol class="flex flex-wrap items-center gap-x-1 gap-y-1">
        <li v-for="(step, index) in trail" :key="step.level" class="flex items-center gap-x-1">
          <!-- A thin rule between levels, the store navigation drawn as a ladder (SRS 15.6) -->
          <span v-if="index > 0" class="trail-rule" aria-hidden="true"></span>
          <button
            type="button"
            class="tap inline-flex items-center gap-1 text-link"
            @click="back(step.level)"
          >
            <!-- The name starts with the visible text, the rest is for screen readers (WCAG 2.5.3) -->
            <span class="spec-label">{{ pad2(index + 1) }}</span>
            {{ step.label }}
            <span class="sr-only">, {{ t.product.change(levelName(step.level)) }}</span>
          </button>
        </li>
      </ol>
    </nav>

    <section class="mt-4 border-t border-line pt-3" aria-labelledby="picker-row-title">
      <h2 id="picker-row-title" class="spec-label">
        {{ pad2(trail.length + (rowLevel === trail.at(-1)?.level ? 0 : 1)) }} {{ rowTitle }}
      </h2>

      <StateLoading v-if="listState === 'loading'" :label="t.product.loading" class="mt-2" />
      <StateError
        v-else-if="listState === 'error'"
        :message="listError"
        class="mt-2"
        @retry="retry"
      />
      <!-- A level with nothing in it says so and offers the way back (FR-143) -->
      <StateEmpty
        v-else-if="listState === 'empty'"
        :title="t.product.empty"
        :message="t.product.emptyBody"
        class="mt-2"
      >
        <button type="button" class="btn btn-secondary" @click="back('line')">
          {{ t.product.back }}
        </button>
      </StateEmpty>
      <Transition v-else name="level" mode="out-in">
        <div
          :key="`${rowLevel}-${pick.line ?? ''}`"
          class="scroll-x mt-2"
          role="group"
          aria-labelledby="picker-row-title"
        >
          <div class="flex gap-1 pb-1">
            <button
              v-for="option in options"
              :key="option.value"
              type="button"
              class="choice text-left"
              :aria-pressed="pick[rowLevel] === option.value"
              @click="go(rowLevel, option.value)"
            >
              <span class="block whitespace-nowrap">{{ option.label }}</span>
              <span v-if="option.note" class="block text-muted">{{ option.note }}</span>
            </button>
          </div>
        </div>
      </Transition>
    </section>

    <!-- The chosen tech is the large card, the others stay a short list (FR-182) -->
    <section
      v-if="selectedTech"
      class="mt-6 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
      aria-labelledby="picked-title"
    >
      <article class="border border-line bg-surface p-3 lg:p-4" data-swatch-host>
        <span class="block h-[96px] border border-line">
          <SwatchView :tech="selectedTech" />
        </span>
        <p class="spec-label mt-1">{{ t.probe.label }}</p>
        <h2 id="picked-title" class="mt-2 text-h2">{{ techName(selectedTech.name) }}</h2>
        <p class="mt-1 text-h3">{{ selectedTech.tagline }}</p>

        <h3 class="spec-label mt-3">{{ t.product.cuts }}</h3>
        <ul v-if="selectedTech.fits.length > 0" class="mt-1 border-t border-line">
          <li
            v-for="fit in selectedTech.fits"
            :key="fit"
            class="flex flex-wrap items-center justify-between gap-2 border-b border-line py-1"
            :aria-current="pick.cut === handleize(fit) ? 'true' : undefined"
            :class="{ 'cut-picked': pick.cut === handleize(fit) }"
          >
            <span>{{ fit }}</span>
            <ExternalLink
              v-if="cutLink(selectedTech, fit)"
              :href="cutLink(selectedTech, fit)!.url"
              :label="
                t.product.buyLabel(
                  t.buy[cutLink(selectedTech, fit)!.channel],
                  `${fit} ${techName(selectedTech.name)}`,
                )
              "
              class="btn"
              :class="pick.cut === handleize(fit) ? 'btn-primary' : 'btn-secondary'"
            >
              {{ t.buy[cutLink(selectedTech, fit)!.channel] }}
            </ExternalLink>
            <span v-else class="text-muted">{{ t.product.noLink }}</span>
          </li>
        </ul>
        <div v-else class="mt-1 flex flex-wrap items-center justify-between gap-2">
          <span class="text-muted">{{ t.product.noCut }}</span>
          <ExternalLink
            v-if="cutLink(selectedTech, null)"
            :href="cutLink(selectedTech, null)!.url"
            :label="
              t.product.buyLabel(
                t.buy[cutLink(selectedTech, null)!.channel],
                techName(selectedTech.name),
              )
            "
            class="btn btn-primary"
          >
            {{ t.buy[cutLink(selectedTech, null)!.channel] }}
          </ExternalLink>
          <span v-else class="text-muted">{{ t.product.noLink }}</span>
        </div>
      </article>

      <nav v-if="otherTechs.length > 0" :aria-labelledby="'others-title'">
        <h2 id="others-title" class="spec-label">{{ t.product.others.tech }}</h2>
        <ul class="mt-1 border-t border-line">
          <li v-for="tech in otherTechs" :key="tech.key" class="border-b border-line">
            <button type="button" class="other-row" data-swatch-host @click="go('tech', tech.key)">
              <span class="block h-4 w-6 flex-none border border-line">
                <SwatchView :tech="tech" />
              </span>
              {{ techName(tech.name) }}
            </button>
          </li>
        </ul>
      </nav>
    </section>

    <section
      v-if="selectedCollab"
      class="mt-6 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
      aria-labelledby="picked-title"
    >
      <article class="border border-line bg-surface p-3 lg:p-4">
        <h2 id="picked-title" class="text-h2">{{ selectedCollab.name }}</h2>
        <p class="mt-1 text-muted">{{ t.product.lines.graphic }}</p>
        <div class="mt-3">
          <span v-if="!selectedCollab.available" class="spec-label">
            {{ t.product.comingSoon }}
          </span>
          <ExternalLink
            v-else-if="selectedCollab.url && selectedCollab.channel"
            :href="selectedCollab.url"
            :label="t.product.buyLabel(t.buy[selectedCollab.channel], selectedCollab.name)"
            class="btn btn-primary"
          >
            {{ t.buy[selectedCollab.channel] }}
          </ExternalLink>
          <span v-else class="text-muted">{{ t.product.noLink }}</span>
        </div>
      </article>

      <nav v-if="otherCollabs.length > 0" aria-labelledby="others-title">
        <h2 id="others-title" class="spec-label">{{ t.product.others.collab }}</h2>
        <ul class="mt-1 border-t border-line">
          <li v-for="collab in otherCollabs" :key="collab.key" class="border-b border-line">
            <button type="button" class="other-row" @click="go('tech', collab.key)">
              {{ collab.name }}
            </button>
          </li>
        </ul>
      </nav>
    </section>
  </div>
</template>

<style scoped>
.trail-rule {
  display: block;
  width: 16px;
  height: 1px;
  background: var(--line-strong);
}

.cut-picked {
  box-shadow: inset 2px 0 var(--signal);
  padding-left: 8px;
}

.other-row {
  display: flex;
  width: 100%;
  min-height: 44px;
  align-items: center;
  gap: 8px;
  text-align: left;
}

.other-row:active {
  background: var(--raised);
}

/* Shows which level changed (FR-181) */
.level-enter-active {
  transition:
    opacity 160ms ease,
    transform 160ms ease;
}

.level-enter-from {
  opacity: 0;
  transform: translateY(4px);
}

@media (hover: hover) {
  .other-row:hover {
    background: var(--raised);
  }
}

@media (prefers-reduced-motion: reduce) {
  .level-enter-active {
    transition: none;
  }
}
</style>
