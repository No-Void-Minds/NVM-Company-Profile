<script setup lang="ts">
import { computed } from 'vue'
import type { Tech } from '@/api/types'
import { useI18n } from '@/i18n'

// Comparison figures (FR-168): "Up to <value>" with label and note, always followed by the
// comparator sentence. Without a comparator nothing shows. limit keeps the top ones (Produk).
const props = defineProps<{
  tech: Pick<Tech, 'metrics' | 'metric_comparator'>
  limit?: number
}>()
const { t } = useI18n()

const shown = computed(() =>
  props.tech.metric_comparator ? props.tech.metrics.slice(0, props.limit) : [],
)
</script>

<template>
  <div v-if="shown.length > 0" class="tech-figures">
    <ul
      class="grid gap-2"
      :class="{ 'sm:grid-cols-2': shown.length > 1 }"
      :aria-label="t.tech.metrics"
    >
      <li v-for="metric in shown" :key="metric.label" class="border-t border-line pt-1">
        <p class="text-h3 leading-tight">{{ t.tech.upTo(metric.value) }}</p>
        <p class="font-bold">{{ metric.label }}</p>
        <p class="text-muted">{{ metric.note }}</p>
      </li>
    </ul>
    <p class="mt-1 text-muted">{{ t.tech.compared(tech.metric_comparator) }}</p>
  </div>
</template>
