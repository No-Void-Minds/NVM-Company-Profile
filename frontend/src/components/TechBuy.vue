<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Tech } from '@/api/types'
import ExternalLink from '@/components/ExternalLink.vue'
import { techLink } from '@/composables/site'
import { useI18n } from '@/i18n'

// One buy button per card (Sprint 32). The cuts with a link are a radio group that picks
// where the button goes; a tech without cuts gets the button straight away (FR-153).
const props = defineProps<{ tech: Tech; idPrefix: string }>()
const { t } = useI18n()

const linked = computed(() => props.tech.fits.filter((fit) => techLink(props.tech, fit)))
const unlinked = computed(() => props.tech.fits.filter((fit) => !techLink(props.tech, fit)))
const picked = ref<string | null>(null)
// The first cut is picked until the visitor picks another, also after the data reloads
const current = computed(() =>
  picked.value && linked.value.includes(picked.value) ? picked.value : (linked.value[0] ?? null),
)
const link = computed(() =>
  props.tech.fits.length === 0
    ? techLink(props.tech, null)
    : current.value
      ? techLink(props.tech, current.value)
      : undefined,
)

const STEP: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }
// Arrow keys move the choice and the focus together, wrapping at both ends (APG radio group)
function onKey(event: KeyboardEvent, index: number) {
  const count = linked.value.length
  let next: number | undefined
  if (event.key in STEP) next = (index + STEP[event.key]! + count) % count
  else if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = count - 1
  if (next === undefined) return
  event.preventDefault()
  picked.value = linked.value[next]!
  const group = (event.currentTarget as HTMLElement).parentElement
  ;(group?.children[next] as HTMLElement | undefined)?.focus()
}
</script>

<template>
  <div>
    <template v-if="linked.length > 0">
      <p :id="`${idPrefix}-cuts`" class="spec-label mt-2">{{ t.product.cuts }}</p>
      <div
        role="radiogroup"
        :aria-labelledby="`${idPrefix}-cuts`"
        class="mt-1 flex flex-wrap gap-1"
      >
        <button
          v-for="(fit, index) in linked"
          :key="fit"
          type="button"
          role="radio"
          class="cut"
          :aria-checked="fit === current"
          :tabindex="fit === current ? 0 : -1"
          @click="picked = fit"
          @keydown="onKey($event, index)"
        >
          {{ fit }}
        </button>
      </div>
    </template>
    <p v-else-if="tech.fits.length === 0" class="mt-2 text-muted">{{ t.product.noCut }}</p>

    <ExternalLink
      v-if="link"
      :href="link.url"
      :label="
        current
          ? t.product.buyLabel(t.product.buyCut[link.channel](current), tech.name)
          : t.product.buyLabel(t.buy[link.channel], tech.name)
      "
      class="btn btn-primary mt-2 w-full md:w-auto"
      data-buy
    >
      {{ current ? t.product.buyCut[link.channel](current) : t.buy[link.channel] }}
    </ExternalLink>

    <!-- A cut without a link stays named, so no cut disappears from view -->
    <p v-if="unlinked.length > 0" class="mt-1 text-muted">
      {{ t.product.noLinkFor(unlinked.join(', ')) }}
    </p>
    <p v-else-if="!link" class="mt-1 text-muted">{{ t.product.noLink }}</p>
  </div>
</template>

<style scoped>
/* A chip that is a choice: 44px square at least, the picked one inverted like .choice */
.cut {
  min-width: 44px;
  min-height: 44px;
  padding: 8px 16px;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-control);
  font-weight: 500;
  transition:
    background-color 160ms ease,
    color 160ms ease;
}

.cut:active {
  background: var(--raised);
}

.cut[aria-checked='true'] {
  border-color: var(--fg);
  background: var(--fg);
  color: var(--bg);
}

@media (hover: hover) {
  .cut:hover:not([aria-checked='true']) {
    background: var(--raised);
  }
}
</style>
