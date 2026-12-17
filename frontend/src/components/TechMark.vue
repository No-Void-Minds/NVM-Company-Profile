<script setup lang="ts">
import { computed } from 'vue'
import type { Tech } from '@/api/types'

// Logo file in public/brand/tech and its width / height, printed by scripts/tech-logos.mjs
// (FR-166). AEZY 2, AEZY COTTON and FORMLOCK 2 reuse their family logo with a suffix (FR-171). Keys
// without an entry have no file yet, so no request is made for them.
const AEZY = { file: 'aezy', ratio: 422 / 160 }
const FORMLOCK = { file: 'formlock', ratio: 800 / 160 }
const TECH_LOGOS: Record<string, { file: string; ratio: number }> = {
  aezy: AEZY,
  'aezy-2': AEZY,
  'aezy-cotton': AEZY,
  formlock: FORMLOCK,
  'formlock-2': FORMLOCK,
  puffmax: { file: 'puffmax', ratio: 813 / 160 },
  antshell: { file: 'antshell', ratio: 379 / 160 },
  curflex: { file: 'curflex', ratio: 946 / 160 },
  therco: { file: 'therco', ratio: 864 / 160 },
  flexe: { file: 'flexe', ratio: 365 / 160 },
}

const props = defineProps<{
  tech: Pick<Tech, 'key' | 'name' | 'logo_suffix' | 'color_light' | 'color_dark'>
  size?: 'list' | 'title'
}>()

const logo = computed(() => TECH_LOGOS[props.tech.key])
// The tech color per theme (FR-170), picked by the CSS below
const colors = computed(() => ({
  '--tech-light': props.tech.color_light,
  '--tech-dark': props.tech.color_dark,
}))
const logoStyle = computed(() => ({
  aspectRatio: String(logo.value?.ratio),
  '--logo': `url('/brand/tech/${logo.value?.file}.png')`,
}))
</script>

<template>
  <span class="tech-mark" :style="colors" :data-size="size ?? 'list'">
    <template v-if="logo">
      <span class="tech-mark-logo" :style="logoStyle" aria-hidden="true"></span>
      <span v-if="tech.logo_suffix" class="tech-mark-suffix" aria-hidden="true">
        {{ tech.logo_suffix }}
      </span>
      <span class="sr-only">{{ tech.name }}</span>
    </template>
    <template v-else>{{ tech.name }}</template>
  </span>
</template>

<style scoped>
.tech-mark {
  --tech: var(--tech-light, var(--fg));
  display: inline-flex;
  align-items: center;
  gap: 0.375em;
  vertical-align: middle;
  color: var(--tech);
}

:root[data-theme='dark'] .tech-mark {
  --tech: var(--tech-dark, var(--fg));
}

/* The white logo is a mask filled with the tech color. A fixed height plus aspect-ratio
   reserves the box before the file loads. */
.tech-mark-logo {
  display: block;
  height: 1.5rem;
  max-width: 100%;
  background-color: currentColor;
  -webkit-mask: var(--logo) left center / contain no-repeat;
  mask: var(--logo) left center / contain no-repeat;
}

.tech-mark-suffix {
  font-size: 1.125rem;
  font-weight: 700;
  line-height: 1;
  letter-spacing: 0.04em;
}

.tech-mark[data-size='title'] .tech-mark-logo {
  height: clamp(2rem, 1.5rem + 2vw, 3rem);
}

.tech-mark[data-size='title'] .tech-mark-suffix {
  font-size: clamp(1.5rem, 1.125rem + 1.5vw, 2.25rem);
}

/* Forced colors drop backgrounds, which would erase the mask. Opting out keeps the tech
   color instead, which can vanish on the system Canvas, so the fill becomes CanvasText. */
@media (forced-colors: active) {
  .tech-mark-logo {
    forced-color-adjust: none;
    background-color: CanvasText;
  }
}
</style>
