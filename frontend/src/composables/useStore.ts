import { computed, ref } from 'vue'
import { api } from '@/api/client'
import type { Channel } from '@/api/types'
import { SHOPEE_URL } from '@/composables/site'

const link = ref<{ channel: Channel; url: string | null } | null>(null)
let loading: Promise<void> | null = null

// The store behind the Home and Gallery buttons follows the buy switch (D-02). Read once per
// page load. Until the API answers, and in prerendered HTML, it is the Shopee store.
export function useStore() {
  if (!import.meta.env.SSR && !loading) {
    loading = api
      .store()
      .then((store) => {
        link.value = store
      })
      .catch(() => {
        loading = null
      })
  }
  const channel = computed<Channel>(() =>
    link.value?.channel === 'shopify' && link.value.url ? 'shopify' : 'shopee',
  )
  const url = computed(() => (channel.value === 'shopify' ? link.value!.url! : SHOPEE_URL))
  return { channel, url }
}
