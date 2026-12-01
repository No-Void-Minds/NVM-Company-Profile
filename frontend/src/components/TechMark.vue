<script setup lang="ts">
import { computed } from 'vue'

// Width / height of public/brand/tech/<key>.png, printed by scripts/tech-logos.mjs (FR-166).
// Only these keys have a file, so no request is made for the others.
const TECH_LOGOS: Record<string, number> = {
  aezy: 422 / 160,
  formlock: 800 / 160,
  puffmax: 813 / 160,
  antshell: 379 / 160,
  curflex: 946 / 160,
  therco: 864 / 160,
}

const props = defineProps<{ techKey: string; name: string; size?: 'list' | 'title' }>()

const ratio = computed(() => TECH_LOGOS[props.techKey])
const logo = computed(() => ({
  aspectRatio: String(ratio.value),
  '--logo': `url('/brand/tech/${props.techKey}.png')`,
}))
</script>

<template>
  <span v-if="ratio" class="tech-mark" :data-size="size ?? 'list'">
    <span class="tech-mark-logo" :style="logo" aria-hidden="true"></span>
    <span class="sr-only">{{ name }}</span>
  </span>
  <template v-else>{{ name }}</template>
</template>

<style scoped>
.tech-mark {
  display: inline-flex;
  vertical-align: middle;
}

/* The white logo is a mask filled with the text color, so it follows the theme, links, and
   hover states. A fixed height plus aspect-ratio reserves the box before the file loads. */
.tech-mark-logo {
  display: block;
  height: 1.5rem;
  max-width: 100%;
  background-color: currentColor;
  -webkit-mask: var(--logo) left center / contain no-repeat;
  mask: var(--logo) left center / contain no-repeat;
}

.tech-mark[data-size='title'] .tech-mark-logo {
  height: clamp(2rem, 1.5rem + 2vw, 3rem);
}

/* Forced colors drop backgrounds, which would erase the mask. Opting out keeps the theme
   color instead, which can vanish on the system Canvas, so the fill becomes CanvasText. */
@media (forced-colors: active) {
  .tech-mark-logo {
    forced-color-adjust: none;
    background-color: CanvasText;
  }
}
</style>
