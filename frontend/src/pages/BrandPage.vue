<script setup lang="ts">
import { useSystemCount } from '@/composables/useSystemCount'
import AppButton from '@/components/AppButton.vue'
import KnitDivider from '@/components/KnitDivider.vue'
import SectionHeading from '@/components/SectionHeading.vue'
import { pad2 } from '@/composables/site'
import { useI18n } from '@/i18n'

const { t, to } = useI18n()
const systemCount = useSystemCount()
</script>

<template>
  <div class="wrap section">
    <SectionHeading level="h1" number="Brand" title="No Void Minds" />
    <p class="mt-4 max-w-[32ch] text-h3">{{ t.brand.statement }}</p>
    <!-- The slogan is the Home title, so it is not repeated here as a heading (FR-161) -->
    <p class="mt-4 max-w-[56ch] text-muted">{{ t.brand.engineeredBody }}</p>
  </div>

  <KnitDivider />

  <section class="wrap section">
    <SectionHeading :title="t.brand.stagesTitle" />
    <ol class="mt-6">
      <li
        v-for="(stage, index) in t.brand.stages"
        :key="index"
        class="grid gap-2 border-t border-line py-4 lg:grid-cols-[1fr_2fr_3fr] lg:gap-6"
      >
        <p class="spec-label">{{ pad2(index + 1) }} {{ stage.label }}</p>
        <h3 class="text-h3">{{ stage.title }}</h3>
        <p class="max-w-[56ch] text-muted">{{ stage.body }}</p>
      </li>
    </ol>
    <!-- Closes the three stages instead of a timeline section (FR-162) -->
    <AppButton :to="to('/teknologi')" variant="secondary" class="mt-4">
      {{ t.cta.seeSystems(systemCount) }}
    </AppButton>
  </section>
</template>
