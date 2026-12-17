<script setup lang="ts">
import type { Tech } from '@/api/types'
import ScoreDots from '@/components/ScoreDots.vue'
import { useI18n } from '@/i18n'

// Scale-of-5 scores against the comparator (FR-169), shared by Teknologi and the Produk card
defineProps<{ tech: Pick<Tech, 'name' | 'scores' | 'score_comparator'> }>()
const { t } = useI18n()
</script>

<template>
  <div v-if="tech.score_comparator && tech.scores.length > 0" class="scroll-x">
    <table class="score-table w-full">
      <caption class="spec-label text-left">
        {{
          t.tech.scoreCaption(tech.score_comparator)
        }}
      </caption>
      <thead>
        <tr>
          <th scope="col">{{ t.tech.scoreAspect }}</th>
          <th scope="col">{{ tech.score_comparator }}</th>
          <th scope="col">{{ tech.name }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="score in tech.scores" :key="score.name">
          <th scope="row">{{ score.name }}</th>
          <td><ScoreDots :value="score.base" /></td>
          <td><ScoreDots :value="score.tech" /></td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.score-table th,
.score-table td {
  padding: 8px 8px 8px 0;
  border-bottom: 1px solid var(--line);
  text-align: left;
  font-weight: 400;
}

/* Dots never wrap; names do, so a narrow card keeps the table inside it */
.score-table td {
  white-space: nowrap;
}

.score-table thead th {
  font-weight: 500;
}
</style>
