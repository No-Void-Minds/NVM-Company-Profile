<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { adminApi, ApiError, errorMessage } from '@/api/client'
import type { AdminCollab, Channel, Gender, Tech, TechLink } from '@/api/types'
import FormField from '@/components/FormField.vue'
import StateEmpty from '@/components/state/StateEmpty.vue'
import StateError from '@/components/state/StateError.vue'
import StateLoading from '@/components/state/StateLoading.vue'
import { GENDERS } from '@/composables/productPicker'
import { handleize, techLink, techName } from '@/composables/site'
import { shopeeUrlError, shopifyUrlError } from '@/composables/shopeeUrl'
import { useAsync } from '@/composables/useAsync'

const CHANNELS: Channel[] = ['shopee', 'shopify']
const CHANNEL_LABEL: Record<Channel, string> = { shopee: 'Shopee', shopify: 'Shopify' }
const GENDER_LABEL: Record<Gender, string> = { men: 'Men', women: 'Women' }

const techs = useAsync(() => adminApi.techs())
const collabs = useAsync(() => adminApi.collabs())
// Shopify links are checked against the host set in Pengaturan (FR-152)
const settings = useAsync(() => adminApi.settings())
const shopifyHost = computed(() => settings.data.value?.shopify_host.host ?? 'novoidminds.id')
const actionError = ref('')
const savedNote = ref('')
// Keys of rows waiting for the server, so a row cannot be saved twice at once.
const saving = ref(new Set<string>())

// Link fields being edited: per tech keyed by channel and fit ('' for the fit-less link),
// per collab one Shopee and one Shopify link
const techDrafts = reactive<Record<string, Record<string, string>>>({})
const collabDrafts = reactive<Record<string, Record<Channel, string>>>({})
const fieldErrors = reactive<Record<string, string>>({})

// A tech with fits gets one field per fit and channel, a tech without fits one per channel (FR-156)
function slots(tech: Tech): (string | null)[] {
  return tech.fits.length > 0 ? tech.fits : [null]
}

const draftKey = (channel: Channel, fit: string | null) => `${channel}:${fit ?? ''}`

function fillTechDraft(tech: Tech) {
  techDrafts[tech.key] = Object.fromEntries(
    CHANNELS.flatMap((channel) =>
      slots(tech).map((fit) => [draftKey(channel, fit), techLink(tech, fit, channel)?.url ?? '']),
    ),
  )
}

function fillCollabDraft(collab: AdminCollab) {
  collabDrafts[collab.key] = { shopee: collab.url ?? '', shopify: collab.url_shopify ?? '' }
}

watch(
  () => techs.data.value,
  (rows) => rows?.forEach((tech) => techDrafts[tech.key] ?? fillTechDraft(tech)),
  { immediate: true },
)
watch(
  () => collabs.data.value,
  (rows) => rows?.forEach((c) => collabDrafts[c.key] ?? fillCollabDraft(c)),
  { immediate: true },
)

function fieldId(owner: string, fit: string | null, channel: Channel = 'shopee') {
  const prefix = channel === 'shopee' ? 'link' : 'link-shopify'
  return `${prefix}-${owner}-${fit ? handleize(fit) : 'tanpa-fit'}`
}

function linkError(channel: Channel, url: string) {
  return channel === 'shopee' ? shopeeUrlError(url) : shopifyUrlError(url, shopifyHost.value)
}

// No optimistic update: the row only changes to what the PATCH response says was saved,
// so a failed request leaves it as it was.
async function save<T extends { key: string }>(
  key: string,
  request: () => Promise<T>,
  rows: { value: T[] | null },
): Promise<{ row: T | null; error: unknown }> {
  if (saving.value.has(key)) return { row: null, error: null }
  actionError.value = ''
  savedNote.value = ''
  saving.value.add(key)
  try {
    const updated = await request()
    rows.value = (rows.value ?? []).map((row) => (row.key === updated.key ? updated : row))
    return { row: updated, error: null }
  } catch (err) {
    actionError.value = `Perubahan tidak tersimpan: ${errorMessage(err)}`
    return { row: null, error: err }
  } finally {
    saving.value.delete(key)
  }
}

function toggleOnRack(tech: Tech) {
  return save(
    `tech:${tech.key}`,
    () => adminApi.updateTech(tech.key, { on_rack: !tech.on_rack }),
    techs.data,
  )
}

function toggleVisible(tech: Tech) {
  return save(
    `tech:${tech.key}`,
    () => adminApi.updateTech(tech.key, { visible: !tech.visible }),
    techs.data,
  )
}

// At least one gender stays checked, the backend refuses an empty list (FR-140)
function nextGenders(current: Gender[], gender: Gender, event: Event): Gender[] | null {
  const next = current.includes(gender)
    ? current.filter((g) => g !== gender)
    : GENDERS.filter((g) => g === gender || current.includes(g))
  if (next.length === 0) {
    ;(event.target as HTMLInputElement).checked = true
    actionError.value = 'Pilih minimal satu gender: Men atau Women.'
    return null
  }
  return next
}

function toggleTechGender(tech: Tech, gender: Gender, event: Event) {
  const genders = nextGenders(tech.genders, gender, event)
  if (!genders) return
  return save(`tech:${tech.key}`, () => adminApi.updateTech(tech.key, { genders }), techs.data)
}

function toggleCollabGender(collab: AdminCollab, gender: Gender, event: Event) {
  const genders = nextGenders(collab.genders, gender, event)
  if (!genders) return
  return save(
    `collab:${collab.key}`,
    () => adminApi.updateCollab(collab.key, { genders }),
    collabs.data,
  )
}

async function saveTechLinks(tech: Tech) {
  const draft = techDrafts[tech.key] ?? {}
  const links: TechLink[] = []
  let valid = true
  for (const channel of CHANNELS) {
    for (const fit of slots(tech)) {
      const id = fieldId(tech.key, fit, channel)
      const url = (draft[draftKey(channel, fit)] ?? '').trim()
      fieldErrors[id] = linkError(channel, url)
      if (fieldErrors[id]) valid = false
      links.push({ fit, url, channel })
    }
  }
  if (!valid) return
  const { row, error } = await save(
    `tech:${tech.key}`,
    () => adminApi.updateTech(tech.key, { links }),
    techs.data,
  )
  if (row) {
    fillTechDraft(row)
    savedNote.value = `Link ${techName(row.name)} tersimpan.`
  }
  // The backend names fields links.<fit> or links for Shopee, links_shopify.<fit> or links_shopify
  if (error instanceof ApiError) {
    for (const [field, message] of Object.entries(error.fields)) {
      const channel: Channel = field.startsWith('links_shopify') ? 'shopify' : 'shopee'
      const fit = field.includes('.') ? field.slice(field.indexOf('.') + 1) : null
      fieldErrors[fieldId(tech.key, fit, channel)] = message
    }
  }
}

function toggleAvailable(collab: AdminCollab) {
  return save(
    `collab:${collab.key}`,
    () => adminApi.updateCollab(collab.key, { available: !collab.available }),
    collabs.data,
  )
}

async function saveCollabLinks(collab: AdminCollab) {
  const draft = collabDrafts[collab.key] ?? { shopee: '', shopify: '' }
  const url = draft.shopee.trim()
  const urlShopify = draft.shopify.trim()
  const shopeeId = fieldId(collab.key, null, 'shopee')
  const shopifyId = fieldId(collab.key, null, 'shopify')
  fieldErrors[shopeeId] = linkError('shopee', url)
  fieldErrors[shopifyId] = linkError('shopify', urlShopify)
  if (fieldErrors[shopeeId] || fieldErrors[shopifyId]) return
  const { row, error } = await save(
    `collab:${collab.key}`,
    () => adminApi.updateCollab(collab.key, { url, url_shopify: urlShopify }),
    collabs.data,
  )
  if (row) {
    fillCollabDraft(row)
    savedNote.value = `Link ${row.name} tersimpan.`
  }
  if (error instanceof ApiError) {
    if (error.fields.url) fieldErrors[shopeeId] = error.fields.url
    if (error.fields.url_shopify) fieldErrors[shopifyId] = error.fields.url_shopify
  }
}
</script>

<template>
  <h1 class="text-h2">Tech dan collab</h1>
  <p class="mt-2 max-w-[60ch] text-muted">
    Perubahan langsung terlihat di situs publik setelah halaman dimuat ulang. Link Shopee hanya
    boleh ke https://shopee.co.id, link Shopify hanya ke {{ shopifyHost }}. Kosongkan untuk
    menghapus link. Tujuan tombol beli diatur di Pengaturan.
  </p>
  <div aria-live="assertive">
    <p v-if="actionError" class="field-error">{{ actionError }}</p>
  </div>
  <p aria-live="polite" class="mt-1 text-muted">{{ savedNote }}</p>

  <section aria-labelledby="catalog-tech" class="mt-4">
    <h2 id="catalog-tech" class="text-h3">Tech</h2>
    <StateLoading v-if="techs.loading.value" label="Memuat tech" class="mt-2" />
    <StateError
      v-else-if="techs.error.value"
      :message="techs.error.value"
      class="mt-2"
      @retry="techs.run"
    />
    <StateEmpty
      v-else-if="(techs.data.value ?? []).length === 0"
      title="Belum ada tech"
      class="mt-2"
    />
    <template v-else>
      <!-- Eleven long rows: a jump list saves scrolling past the rest to reach one tech -->
      <nav aria-label="Lompat ke tech" class="mt-2">
        <ul class="flex flex-wrap gap-x-3">
          <li v-for="tech in techs.data.value" :key="tech.key">
            <a :href="`#tech-${tech.key}`" class="text-link inline-flex min-h-[44px] items-center">
              {{ techName(tech.name) }}
            </a>
          </li>
          <li>
            <a href="#catalog-collab" class="text-link inline-flex min-h-[44px] items-center">
              Collab
            </a>
          </li>
        </ul>
      </nav>
      <ul class="mt-2 border-t border-line">
        <li
          v-for="tech in techs.data.value"
          :id="`tech-${tech.key}`"
          :key="tech.key"
          class="border-b border-line py-3"
          :data-tech="tech.key"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="text-h3">
              {{ techName(tech.name) }}
              <span v-if="!tech.visible" class="spec-label ml-1">Tersembunyi</span>
            </h3>
            <div class="flex flex-wrap items-center gap-2">
              <label class="check-row">
                <input
                  type="checkbox"
                  :checked="tech.visible"
                  :aria-busy="saving.has(`tech:${tech.key}`)"
                  @change="toggleVisible(tech)"
                />
                Tampil di situs
              </label>
              <button
                type="button"
                class="btn btn-secondary min-h-[44px]"
                :aria-busy="saving.has(`tech:${tech.key}`)"
                @click="toggleOnRack(tech)"
              >
                <span class="sr-only">{{ tech.name }}: </span>
                {{ tech.on_rack ? 'On the rack' : 'Belum tersedia' }}
              </button>
            </div>
          </div>

          <fieldset class="mt-2 flex flex-wrap items-center gap-x-4">
            <legend class="field-label">Gender {{ techName(tech.name) }}</legend>
            <label v-for="gender in GENDERS" :key="gender" class="check-row">
              <input
                type="checkbox"
                :checked="tech.genders.includes(gender)"
                :aria-busy="saving.has(`tech:${tech.key}`)"
                @change="toggleTechGender(tech, gender, $event)"
              />
              {{ GENDER_LABEL[gender] }}
            </label>
          </fieldset>

          <form
            class="mt-2 grid gap-2 md:grid-cols-2"
            novalidate
            @submit.prevent="saveTechLinks(tech)"
          >
            <template v-for="fit in slots(tech)" :key="fit ?? ''">
              <FormField
                v-for="channel in CHANNELS"
                :id="fieldId(tech.key, fit, channel)"
                :key="channel"
                v-slot="f"
                :label="`Link ${CHANNEL_LABEL[channel]} ${fit ?? '(tanpa fit)'}`"
                :error="fieldErrors[fieldId(tech.key, fit, channel)]"
                optional
              >
                <input
                  :id="fieldId(tech.key, fit, channel)"
                  v-model="techDrafts[tech.key]![draftKey(channel, fit)]"
                  type="url"
                  inputmode="url"
                  autocomplete="off"
                  spellcheck="false"
                  class="field-input"
                  :placeholder="
                    channel === 'shopee' ? 'https://shopee.co.id/...' : `https://${shopifyHost}/...`
                  "
                  :aria-describedby="f.describedby"
                  :aria-invalid="f.invalid"
                />
              </FormField>
            </template>
            <div class="md:col-span-2">
              <button
                type="submit"
                class="btn btn-primary"
                :aria-busy="saving.has(`tech:${tech.key}`)"
              >
                Simpan link {{ techName(tech.name) }}
              </button>
            </div>
          </form>
        </li>
      </ul>
    </template>
  </section>

  <section aria-labelledby="catalog-collab" class="mt-6">
    <h2 id="catalog-collab" class="text-h3">Collab</h2>
    <StateLoading v-if="collabs.loading.value" label="Memuat collab" class="mt-2" />
    <StateError
      v-else-if="collabs.error.value"
      :message="collabs.error.value"
      class="mt-2"
      @retry="collabs.run"
    />
    <StateEmpty
      v-else-if="(collabs.data.value ?? []).length === 0"
      title="Belum ada collab"
      class="mt-2"
    />
    <ul v-else class="mt-2 border-t border-line">
      <li
        v-for="collab in collabs.data.value"
        :key="collab.key"
        class="border-b border-line py-3"
        :data-collab="collab.key"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="text-h3">{{ collab.name }}</h3>
          <button
            type="button"
            class="btn btn-secondary min-h-[44px]"
            :aria-busy="saving.has(`collab:${collab.key}`)"
            @click="toggleAvailable(collab)"
          >
            <span class="sr-only">{{ collab.name }}: </span>
            {{ collab.available ? 'Tersedia' : 'Coming soon' }}
          </button>
        </div>
        <fieldset class="mt-2 flex flex-wrap items-center gap-x-4">
          <legend class="field-label">Gender {{ collab.name }}</legend>
          <label v-for="gender in GENDERS" :key="gender" class="check-row">
            <input
              type="checkbox"
              :checked="collab.genders.includes(gender)"
              :aria-busy="saving.has(`collab:${collab.key}`)"
              @change="toggleCollabGender(collab, gender, $event)"
            />
            {{ GENDER_LABEL[gender] }}
          </label>
        </fieldset>
        <form
          class="mt-2 grid gap-2 md:grid-cols-2"
          novalidate
          @submit.prevent="saveCollabLinks(collab)"
        >
          <FormField
            v-for="channel in CHANNELS"
            :id="fieldId(collab.key, null, channel)"
            :key="channel"
            v-slot="f"
            :label="`Link koleksi ${CHANNEL_LABEL[channel]}`"
            :error="fieldErrors[fieldId(collab.key, null, channel)]"
            optional
          >
            <input
              :id="fieldId(collab.key, null, channel)"
              v-model="collabDrafts[collab.key]![channel]"
              type="url"
              inputmode="url"
              autocomplete="off"
              spellcheck="false"
              class="field-input"
              :placeholder="
                channel === 'shopee'
                  ? 'https://shopee.co.id/novoidminds?shopCollection=...'
                  : `https://${shopifyHost}/collections/...`
              "
              :aria-describedby="f.describedby"
              :aria-invalid="f.invalid"
            />
          </FormField>
          <div class="md:col-span-2">
            <button
              type="submit"
              class="btn btn-primary"
              :aria-busy="saving.has(`collab:${collab.key}`)"
            >
              Simpan link {{ collab.name }}
            </button>
          </div>
        </form>
      </li>
    </ul>
  </section>
</template>
