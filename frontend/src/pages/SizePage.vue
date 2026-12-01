<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { api, ApiError } from '@/api/client'
import type { Gender, Tech } from '@/api/types'
import AppButton from '@/components/AppButton.vue'
import FormField from '@/components/FormField.vue'
import IconSvg from '@/components/IconSvg.vue'
import SectionHeading from '@/components/SectionHeading.vue'
import SizeRuler from '@/components/SizeRuler.vue'
import StateEmpty from '@/components/state/StateEmpty.vue'
import StateError from '@/components/state/StateError.vue'
import StateLoading from '@/components/state/StateLoading.vue'
import { GENDERS, isGender } from '@/composables/productPicker'
import { sizeChartKey, techLink, techName, whatsappUrl } from '@/composables/site'
import { useAsync } from '@/composables/useAsync'
import { useI18n } from '@/i18n'
import {
  parseSizeChart,
  recommendByGarment,
  recommendByHeight,
} from '@/composables/useSizeRecommendation'

type Mode = 'height' | 'garment'

const route = useRoute()
const { lang, t } = useI18n()
// Gender comes first, then only that gender's techs and cuts (FR-146)
const gender = ref<Gender | null>(null)
// Read after mount to match the prerendered page, and before useAsync so the first fetch sees it
onMounted(() => {
  if (isGender(route.query.g)) gender.value = route.query.g
})
const techs = useAsync(async () => {
  // A link with ?tech= but no ?g= (from before v1.3) takes the gender of that tech
  if (!gender.value && typeof route.query.tech === 'string') {
    const all = await api.techs(lang.value)
    const linked = all.find((item) => item.key === route.query.tech)
    if (!linked) return [] as Tech[]
    gender.value = linked.genders[0]
  }
  return gender.value ? api.techs(lang.value, gender.value) : ([] as Tech[])
})
// A gender set while loading came from the linked tech, the load already continues with it
watch(gender, () => {
  if (!techs.loading.value) void techs.run()
})

const techKey = ref('')
const fit = ref('')
const mode = ref<Mode>('height')
const height = ref<number | null>(null)
const garmentWidth = ref<number | null>(null)
const garmentLength = ref<number | null>(null)

const tech = computed(() => (techs.data.value ?? []).find((t) => t.key === techKey.value) ?? null)

watch(techs.data, (list) => {
  if (!list || list.length === 0) return
  const fromQuery = list.find((t) => t.key === route.query.tech)
  techKey.value = (fromQuery ?? list[0]).key
  const wanted = String(route.query.fit ?? '')
  if ((fromQuery ?? list[0]).fits.includes(wanted)) fit.value = wanted
})

watch(tech, (current) => {
  if (current && !current.fits.includes(fit.value)) fit.value = current.fits[0] ?? ''
})

const chartKey = computed(() => (tech.value ? sizeChartKey(tech.value.key, fit.value || null) : ''))
const comboLabel = computed(() =>
  tech.value ? [techName(tech.value.name), fit.value].filter(Boolean).join(' ') : '',
)

// A 404 is an answer here (FR-75), only other failures count as errors.
const chart = useAsync(
  () =>
    api.sizeChart(chartKey.value).catch((err) => {
      if (err instanceof ApiError && err.status === 404) return null
      throw err
    }),
  { immediate: false },
)

watch(chartKey, (key) => {
  if (key) void chart.run()
})

const parsed = computed(() => (chart.data.value ? parseSizeChart(chart.data.value.rows) : null))

const result = computed(() => {
  if (!parsed.value) return null
  if (mode.value === 'height') {
    if (height.value === null || height.value < 50 || height.value > 260) return null
    return recommendByHeight(parsed.value, height.value)
  }
  if (!garmentWidth.value || !garmentLength.value) return null
  return recommendByGarment(parsed.value, garmentWidth.value, garmentLength.value)
})

const selected = computed(() => result.value?.sizes ?? [])

// Only a combination with a buy link gets the button, labelled by its channel (FR-133, FR-154)
const shopLink = computed(() => (tech.value ? techLink(tech.value, fit.value || null) : undefined))

const askWhatsapp = computed(() =>
  whatsappUrl(
    t.value.size
      .askMessage(tech.value?.name ?? '', fit.value, selected.value)
      .replace(/\s+/g, ' ')
      .replace(' ,', ',')
      .replace(' .', '.'),
  ),
)

const tabs = computed<Array<{ key: Mode; label: string }>>(() => [
  { key: 'height', label: t.value.size.byHeight },
  { key: 'garment', label: t.value.size.byGarment },
])

function onTabKeydown(event: KeyboardEvent) {
  if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
  event.preventDefault()
  mode.value = mode.value === 'height' ? 'garment' : 'height'
  void nextTick(() => document.getElementById(`tab-${mode.value}`)?.focus())
}

// Size marker: one bar slides to the chosen rows instead of each row lighting up alone.
const tableWrap = ref<HTMLElement | null>(null)
const markerStyle = ref<Record<string, string> | null>(null)
const resultLine = ref<HTMLElement | null>(null)

// Runs on change (Enter or leaving the field), never while typing, and only scrolls, so focus
// stays put. CSS scroll-behavior makes it instant under reduced motion.
function showResult() {
  void nextTick(() => {
    if (result.value) resultLine.value?.scrollIntoView({ block: 'start' })
  })
}

function placeMarker() {
  const wrap = tableWrap.value
  const rows = wrap?.querySelectorAll<HTMLElement>('tr[data-selected="true"]')
  if (!wrap || !rows || rows.length === 0) {
    markerStyle.value = null
    return
  }
  const origin = wrap.getBoundingClientRect()
  const top = rows[0].getBoundingClientRect().top - origin.top
  const bottom = rows[rows.length - 1].getBoundingClientRect().bottom - origin.top
  markerStyle.value = { transform: `translateY(${top}px)`, height: `${bottom - top}px` }
}

watch([selected, parsed, mode], () => void nextTick(placeMarker))

if (!import.meta.env.SSR) {
  window.addEventListener('resize', placeMarker)
  onBeforeUnmount(() => window.removeEventListener('resize', placeMarker))
}
</script>

<template>
  <div class="wrap section">
    <SectionHeading level="h1" number="Size" :title="t.size.title" :lead="t.size.lead" />

    <div class="mt-6">
      <p id="size-gender-label" class="spec-label">{{ t.gender.label }}</p>
      <div role="group" aria-labelledby="size-gender-label" class="mt-1 flex flex-wrap gap-1">
        <button
          v-for="key in GENDERS"
          :key="key"
          type="button"
          class="choice"
          :aria-pressed="gender === key"
          @click="gender = key"
        >
          {{ t.gender[key] }}
        </button>
      </div>
    </div>

    <p v-if="!gender && !techs.loading.value" class="mt-3 text-muted">{{ t.size.pickGender }}</p>
    <StateLoading v-else-if="techs.loading.value" :label="t.size.loading" class="mt-6" />
    <StateError
      v-else-if="techs.error.value"
      :message="techs.error.value"
      class="mt-6"
      @retry="techs.run"
    />
    <StateEmpty
      v-else-if="!tech"
      :title="t.size.empty"
      :message="t.size.chartEmptyBody"
      class="mt-6"
    >
      <AppButton :href="askWhatsapp">
        <IconSvg name="chat" />
        {{ t.size.ask }}
      </AppButton>
    </StateEmpty>

    <div v-else class="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-6">
      <div class="grid content-start gap-3">
        <FormField id="size-tech" v-slot="f" :label="t.size.tech">
          <select
            id="size-tech"
            v-model="techKey"
            class="field-input"
            :aria-describedby="f.describedby"
          >
            <option v-for="item in techs.data.value" :key="item.key" :value="item.key">
              {{ techName(item.name) }}
            </option>
          </select>
        </FormField>

        <FormField v-if="tech.fits.length > 0" id="size-fit" v-slot="f" :label="t.size.fit">
          <select id="size-fit" v-model="fit" class="field-input" :aria-describedby="f.describedby">
            <option v-for="item in tech.fits" :key="item" :value="item">{{ item }}</option>
          </select>
        </FormField>
        <p v-else class="text-muted">{{ t.size.noFit(techName(tech.name)) }}</p>

        <div>
          <div role="tablist" :aria-label="t.size.modes" class="flex border-b border-line">
            <button
              v-for="tab in tabs"
              :id="`tab-${tab.key}`"
              :key="tab.key"
              type="button"
              role="tab"
              class="tab-button"
              :aria-selected="mode === tab.key"
              :aria-controls="`panel-${tab.key}`"
              :tabindex="mode === tab.key ? 0 : -1"
              @click="mode = tab.key"
              @keydown="onTabKeydown"
            >
              {{ tab.label }}
            </button>
          </div>

          <div
            v-if="mode === 'height'"
            id="panel-height"
            role="tabpanel"
            aria-labelledby="tab-height"
            class="pt-3"
          >
            <FormField id="size-height" v-slot="f" :label="t.size.height">
              <input
                id="size-height"
                v-model.number="height"
                type="number"
                inputmode="decimal"
                enterkeyhint="done"
                min="50"
                max="260"
                class="field-input"
                :aria-describedby="f.describedby"
                @change="showResult"
              />
            </FormField>
          </div>

          <div
            v-else
            id="panel-garment"
            role="tabpanel"
            aria-labelledby="tab-garment"
            class="grid gap-2 pt-3 sm:grid-cols-2"
          >
            <FormField id="size-width" v-slot="f" :label="t.size.width">
              <input
                id="size-width"
                v-model.number="garmentWidth"
                type="number"
                inputmode="decimal"
                enterkeyhint="done"
                min="1"
                step="0.5"
                class="field-input"
                :aria-describedby="f.describedby"
                @change="showResult"
              />
            </FormField>
            <FormField id="size-length" v-slot="f" :label="t.size.length">
              <input
                id="size-length"
                v-model.number="garmentLength"
                type="number"
                inputmode="decimal"
                enterkeyhint="done"
                min="1"
                step="0.5"
                class="field-input"
                :aria-describedby="f.describedby"
                @change="showResult"
              />
            </FormField>
          </div>
        </div>
      </div>

      <section aria-labelledby="size-result-title">
        <h2 id="size-result-title" class="text-h3">{{ comboLabel }}</h2>

        <StateLoading v-if="chart.loading.value" :label="t.size.chartLoading" class="mt-3" />
        <StateError
          v-else-if="chart.error.value"
          :message="chart.error.value"
          class="mt-3"
          @retry="chart.run"
        />
        <StateEmpty
          v-else-if="!parsed"
          :title="t.size.chartEmptyTitle"
          :message="t.size.chartEmptyBody"
          class="mt-3"
        >
          <AppButton :href="askWhatsapp">
            <IconSvg name="chat" />
            {{ t.size.ask }}
          </AppButton>
        </StateEmpty>

        <template v-else>
          <p ref="resultLine" class="mt-2 min-h-[56px]" role="status" aria-live="polite">
            <template v-if="result && result.between">
              {{ t.size.betweenBefore }}
              <strong class="font-normal text-signal">{{ selected[0] }}</strong>
              {{ t.size.and }}
              <strong class="font-normal text-signal">{{ selected[1] }}</strong
              >{{ t.size.betweenAfter }}
            </template>
            <template v-else-if="result">
              {{ t.size.recommendation }}
              <strong class="text-h2 font-normal text-signal">{{ selected[0] }}</strong>
            </template>
            <template v-else>
              <span class="text-muted">{{ t.size.prompt }}</span>
            </template>
          </p>

          <!-- Height in Mode A, tee width in Mode B: the number the table is matched on -->
          <SizeRuler
            :value="mode === 'height' ? height : garmentWidth"
            :min="mode === 'height' ? 140 : 40"
            :max="mode === 'height' ? 210 : 70"
            class="mt-2"
          />

          <div
            ref="tableWrap"
            class="scroll-x relative mt-2 border border-line"
            tabindex="0"
            role="region"
            :aria-label="t.size.tableRegion"
          >
            <div
              v-if="markerStyle"
              class="size-marker"
              :style="markerStyle"
              aria-hidden="true"
            ></div>
            <table class="spec-table size-table relative min-w-[560px]">
              <caption class="sr-only">
                {{
                  chart.data.value?.title
                }}
              </caption>
              <thead>
                <tr>
                  <th v-for="header in parsed.headers" :key="header" scope="col">{{ header }}</th>
                  <th v-if="result && mode === 'garment'" scope="col">{{ t.size.difference }}</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="row in parsed.rows"
                  :key="row.size"
                  :data-selected="selected.includes(row.size)"
                  :aria-current="selected.includes(row.size) ? 'true' : undefined"
                >
                  <td v-for="(cell, index) in row.cells" :key="index">
                    {{ cell }}
                    <span v-if="index === 0 && selected.includes(row.size)" class="sr-only">
                      {{ t.size.selected }}
                    </span>
                  </td>
                  <td v-if="result && mode === 'garment'">{{ result.differences[row.size] }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <p class="field-hint sm:hidden">{{ t.size.scrollHint }}</p>
          <ul class="field-hint">
            <li>{{ t.size.tolerance }}</li>
            <li>{{ t.size.heightNote }}</li>
          </ul>
          <!-- The store note repeats the lines above, so it stays one tap away and untranslated -->
          <details v-if="chart.data.value?.note" class="field-hint">
            <summary class="text-link min-h-[44px] py-2">
              {{ t.size.storeNote }}
            </summary>
            <p class="whitespace-pre-line" lang="en">{{ chart.data.value.note }}</p>
          </details>

          <div class="mt-3 flex flex-wrap gap-2">
            <AppButton v-if="shopLink" :href="shopLink.url">
              {{ t.size.shopCta[shopLink.channel] }}
            </AppButton>
            <AppButton :href="askWhatsapp" :variant="result?.between ? 'primary' : 'secondary'">
              <IconSvg name="chat" />
              {{ t.size.ask }}
            </AppButton>
          </div>
        </template>
      </section>
    </div>
  </div>
</template>

<style scoped>
.tab-button {
  flex: 1;
  min-height: 48px;
  padding: 8px;
  color: var(--muted);
  border-bottom: 2px solid transparent;
}

.tab-button:active {
  background: var(--raised);
}

.tab-button[aria-selected='true'] {
  color: var(--fg);
  border-bottom-color: var(--fg);
}

.size-marker {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  min-width: 560px;
  background: var(--raised);
  border-left: 2px solid var(--signal);
  /* Waits for the ruler needle (400 ms), then points at the row */
  transition:
    transform 240ms ease 400ms,
    height 240ms ease 400ms;
}

/* The size column stays in view while the other columns scroll under it */
.size-table th:first-child,
.size-table td:first-child {
  position: sticky;
  left: 0;
  z-index: 1;
  background: var(--bg);
}

.size-table tr[data-selected='true'] td:first-child {
  background: var(--raised);
  box-shadow: inset 2px 0 var(--signal);
}

@media (prefers-reduced-motion: reduce) {
  .size-marker {
    transition-delay: 0s;
  }
}
</style>
