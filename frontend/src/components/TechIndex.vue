<script setup lang="ts">
import type { Tech } from '@/api/types'
import TechMark from '@/components/TechMark.vue'
import { useI18n } from '@/i18n'

// A row of colored tech logos, each a link (FR-179, FR-183a). Teknologi opens the tech's panel,
// produk jumps to its card on the same page. The row scrolls inside itself on a phone, and its
// height is fixed so the logos arriving after load do not push the page down.
defineProps<{ techs: Tech[]; target: 'teknologi' | 'produk'; label: string }>()
const { to } = useI18n()
</script>

<template>
  <nav :aria-label="label" class="tech-index">
    <ul class="flex gap-1">
      <li v-for="tech in techs" :key="tech.key" class="flex-none">
        <RouterLink
          v-if="target === 'teknologi'"
          :to="`${to('/teknologi')}#lab-${tech.key}`"
          class="tech-index-link"
        >
          <TechMark :tech="tech" />
        </RouterLink>
        <a v-else :href="`#produk-${tech.key}`" class="tech-index-link">
          <TechMark :tech="tech" />
        </a>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
/* Positioned, so the sr-only names inside stay clipped by this box and not by the page */
.tech-index {
  position: relative;
  min-height: 56px;
  overflow-x: auto;
  overscroll-behavior-x: contain;
}

.tech-index-link {
  display: flex;
  align-items: center;
  min-height: 48px;
  padding-inline: 8px;
  border-bottom: 2px solid transparent;
}

.tech-index-link:active {
  background: var(--raised);
}

@media (hover: hover) {
  .tech-index-link:hover {
    border-bottom-color: var(--line-strong);
  }
}
</style>
