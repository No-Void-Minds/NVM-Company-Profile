<script setup lang="ts">
import { useI18n } from '@/i18n'

// One score on the scale of 5 (FR-169): dots for the eye, "n of 5" for screen readers
defineProps<{ value: number }>()
const { t } = useI18n()
</script>

<template>
  <span class="score-dots">
    <span
      v-for="dot in 5"
      :key="dot"
      class="score-dot"
      :data-filled="dot <= value"
      aria-hidden="true"
    ></span>
    <span class="sr-only">{{ t.tech.scoreValue(value) }}</span>
  </span>
</template>

<style scoped>
.score-dots {
  display: inline-flex;
  gap: 4px;
  vertical-align: middle;
}

.score-dot {
  width: 10px;
  height: 10px;
  border: 1px solid var(--line-strong);
  border-radius: 50%;
}

.score-dot[data-filled='true'] {
  border-color: var(--fg);
  background-color: var(--fg);
}

/* Forced colors drop backgrounds, which would make every dot look empty */
@media (forced-colors: active) {
  .score-dot {
    forced-color-adjust: none;
    border-color: CanvasText;
  }

  .score-dot[data-filled='true'] {
    background-color: CanvasText;
  }
}
</style>
