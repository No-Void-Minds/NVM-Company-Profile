<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { adminApi, ApiError, errorMessage } from '@/api/client'
import type { Channel, ShopifyMissing } from '@/api/types'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import FormField from '@/components/FormField.vue'
import StateError from '@/components/state/StateError.vue'
import StateLoading from '@/components/state/StateLoading.vue'
import { useAsync } from '@/composables/useAsync'
import { formatDateTime } from '@/i18n'

const CHANNEL_NAME: Record<Channel, string> = { shopee: 'Shopee', shopify: 'toko Shopify NVM' }

const settings = useAsync(() => adminApi.settings())
const gate = computed(() => settings.data.value?.password_gate ?? null)
const channel = computed(() => settings.data.value?.buy_channel ?? null)
const host = computed(() => settings.data.value?.shopify_host ?? null)
// Which change the one dialog is confirming
const confirming = ref<'gate' | 'channel' | null>(null)
const saving = ref(false)
const actionError = ref('')
const savedNote = ref('')

const hostDraft = ref('')
const hostError = ref('')
watch(host, (value) => (hostDraft.value = value?.host ?? ''), { immediate: true })

// Counted again every time the dialog opens, so the number matches the catalog right now (FR-155)
const missing = ref<ShopifyMissing | null>(null)
const missingError = ref('')

async function askChannel() {
  missing.value = null
  missingError.value = ''
  confirming.value = 'channel'
  if (channel.value?.channel === 'shopify') return
  try {
    missing.value = await adminApi.shopifyMissing()
  } catch (err) {
    missingError.value = errorMessage(err)
  }
}

// Both gate directions change who can see the site at once, so each needs a confirmation (FR-125).
const gateDialog = computed(() =>
  gate.value?.enabled
    ? {
        title: 'Buka situs untuk semua orang?',
        message:
          'Halaman password akan dimatikan. Semua orang, termasuk mesin pencari, langsung bisa membuka seluruh situs dan API publiknya.',
        confirm: 'Matikan halaman password',
      }
    : {
        title: 'Kunci situs dengan halaman password?',
        message:
          'Pengunjung tanpa akun admin langsung hanya melihat halaman password. Mesin pencari diminta tidak mengindeks situs. Tim tetap bisa masuk dengan akun admin.',
        confirm: 'Aktifkan halaman password',
      },
)

// The warning about empty Shopify links informs, it never blocks the switch (FR-155)
const channelDialog = computed(() => {
  if (channel.value?.channel === 'shopify') {
    return {
      title: 'Kembalikan tombol beli ke Shopee?',
      message: 'Semua tombol beli di situs langsung menuju Shopee lagi.',
      confirm: 'Pindah ke Shopee',
    }
  }
  const count = missing.value
    ? `Masih ada ${missing.value.total} tempat beli tanpa link Shopify (${missing.value.techs} potongan tech, ${missing.value.collabs} collab). Tempat itu tetap menuju Shopee.`
    : missingError.value
      ? `Jumlah link Shopify yang kosong tidak bisa dihitung: ${missingError.value}`
      : 'Menghitung link Shopify yang masih kosong.'
  return {
    title: 'Pindah tombol beli ke toko Shopify NVM?',
    message: `Tombol beli yang punya link Shopify langsung menuju toko di ${host.value?.host ?? ''}. ${count}`,
    confirm: 'Pindah ke toko Shopify',
  }
})

const dialog = computed(() =>
  confirming.value === 'channel' ? channelDialog.value : gateDialog.value,
)

async function apply() {
  const what = confirming.value
  if (!settings.data.value || saving.value || !what) return
  confirming.value = null
  saving.value = true
  actionError.value = ''
  savedNote.value = ''
  try {
    if (what === 'gate') {
      const updated = await adminApi.setPasswordGate(!settings.data.value.password_gate.enabled)
      settings.data.value = { ...settings.data.value, password_gate: updated }
    } else {
      const next: Channel =
        settings.data.value.buy_channel.channel === 'shopify' ? 'shopee' : 'shopify'
      const updated = await adminApi.setBuyChannel(next)
      settings.data.value = { ...settings.data.value, buy_channel: updated }
      savedNote.value = `Tombol beli sekarang menuju ${CHANNEL_NAME[next]}.`
    }
  } catch (err) {
    actionError.value = `Perubahan tidak tersimpan: ${errorMessage(err)}`
  } finally {
    saving.value = false
  }
}

const HOST = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/

// A new host only affects links saved from now on, stored links stay (AC-28)
async function saveHost() {
  if (!settings.data.value || saving.value) return
  const value = hostDraft.value.trim()
  hostError.value = HOST.test(value) ? '' : 'Isi domain saja, huruf kecil, contoh novoidminds.id.'
  if (hostError.value) return
  saving.value = true
  actionError.value = ''
  savedNote.value = ''
  try {
    const updated = await adminApi.setShopifyHost(value)
    settings.data.value = { ...settings.data.value, shopify_host: updated }
    savedNote.value = `Domain toko Shopify sekarang ${updated.host}.`
  } catch (err) {
    actionError.value = `Perubahan tidak tersimpan: ${errorMessage(err)}`
    if (err instanceof ApiError && err.fields.host) hostError.value = err.fields.host
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <h1 class="text-h2">Pengaturan</h1>

  <section aria-labelledby="gate-title" class="mt-4 max-w-[720px] border border-line p-3">
    <h2 id="gate-title" class="text-h3">Halaman password</h2>
    <p class="mt-1 text-muted">
      Saat aktif, pengunjung hanya melihat halaman password. Tim masuk dengan akun admin.
    </p>

    <StateLoading
      v-if="settings.loading.value"
      label="Memuat pengaturan"
      height="120px"
      class="mt-3"
    />
    <StateError
      v-else-if="settings.error.value"
      :message="settings.error.value"
      class="mt-3"
      @retry="settings.run"
    />

    <template v-else-if="gate">
      <dl class="mt-3 grid gap-2 sm:grid-cols-2">
        <div>
          <dt class="spec-label">Status sekarang</dt>
          <dd class="mt-1" :class="{ 'text-signal': gate.enabled }">
            {{ gate.enabled ? 'Aktif, situs terkunci' : 'Mati, situs terbuka untuk semua orang' }}
          </dd>
        </div>
        <div>
          <dt class="spec-label">Terakhir diubah</dt>
          <dd class="mt-1">
            <template v-if="gate.updated_by">
              {{ formatDateTime(gate.updated_at) }} oleh {{ gate.updated_by }}
            </template>
            <template v-else>Belum pernah diubah sejak dipasang</template>
          </dd>
        </div>
      </dl>
      <button
        type="button"
        class="btn btn-secondary mt-3"
        :disabled="saving"
        :aria-busy="saving"
        @click="confirming = 'gate'"
      >
        {{ gate.enabled ? 'Matikan halaman password' : 'Aktifkan halaman password' }}
      </button>
    </template>
  </section>

  <section
    v-if="channel && host"
    aria-labelledby="channel-title"
    class="mt-4 max-w-[720px] border border-line p-3"
  >
    <h2 id="channel-title" class="text-h3">Tujuan tombol beli</h2>
    <p class="mt-1 text-muted">
      Tombol beli di situs menuju Shopee atau toko Shopify NVM. Item tanpa link Shopify tetap menuju
      Shopee. Perubahan langsung berlaku tanpa deploy.
    </p>
    <dl class="mt-3 grid gap-2 sm:grid-cols-2">
      <div>
        <dt class="spec-label">Tujuan sekarang</dt>
        <dd class="mt-1" :class="{ 'text-signal': channel.channel === 'shopify' }">
          {{ CHANNEL_NAME[channel.channel] }}
        </dd>
      </div>
      <div>
        <dt class="spec-label">Terakhir diubah</dt>
        <dd class="mt-1">
          <template v-if="channel.updated_by">
            {{ formatDateTime(channel.updated_at) }} oleh {{ channel.updated_by }}
          </template>
          <template v-else>Belum pernah diubah sejak dipasang</template>
        </dd>
      </div>
    </dl>
    <button
      type="button"
      class="btn btn-secondary mt-3"
      :disabled="saving"
      :aria-busy="saving"
      @click="askChannel"
    >
      {{ channel.channel === 'shopify' ? 'Pindah ke Shopee' : 'Pindah ke toko Shopify' }}
    </button>

    <form class="mt-4 flex flex-wrap items-end gap-2" novalidate @submit.prevent="saveHost">
      <FormField
        id="shopify-host"
        v-slot="f"
        class="min-w-0 flex-1 basis-[240px]"
        label="Domain toko Shopify"
        hint="Link Shopify yang disimpan setelah ini wajib memakai domain ini. Link lama tidak dihapus."
        :error="hostError"
      >
        <input
          id="shopify-host"
          v-model="hostDraft"
          type="text"
          inputmode="url"
          autocomplete="off"
          spellcheck="false"
          class="field-input"
          placeholder="novoidminds.id"
          :aria-describedby="f.describedby"
          :aria-invalid="f.invalid"
        />
      </FormField>
      <button type="submit" class="btn btn-primary" :aria-busy="saving">Simpan domain</button>
    </form>
  </section>

  <div aria-live="assertive">
    <p v-if="actionError" class="field-error">{{ actionError }}</p>
  </div>
  <p aria-live="polite" class="mt-1 text-muted">{{ savedNote }}</p>

  <ConfirmDialog
    :open="confirming !== null"
    :title="dialog.title"
    :message="dialog.message"
    :confirm-label="dialog.confirm"
    @confirm="apply"
    @cancel="confirming = null"
  />
</template>
