// Link building and brand constants shared across pages.
import type { Channel, Gender, Tech, TechLink } from '@/api/types'

// The NVM store on Shopee, where every buy link leads (FR-131)
export const SHOPEE_URL =
  (import.meta.env.VITE_SHOPEE_URL as string | undefined) || 'https://shopee.co.id/novoidminds'
export const WHATSAPP_NUMBER = '6282111228700'
export const WHATSAPP_DISPLAY = '+62 821-1122-8700'

export const MARKETPLACE_LINKS = [
  { label: 'Shopee', url: SHOPEE_URL },
  { label: 'TikTok Shop', url: import.meta.env.VITE_TIKTOK_SHOP_URL as string | undefined },
].filter((link): link is { label: string; url: string } => Boolean(link.url))

export const INSTAGRAM_URL = (import.meta.env.VITE_INSTAGRAM_URL as string | undefined) || ''

// Labels live in the dictionaries under needs
export const NEED_KEYS = ['hot', 'shape', 'move', 'soft', 'cold', 'layer'] as const
export type NeedKey = (typeof NEED_KEYS)[number]

export function isNeedKey(value: string): value is NeedKey {
  return (NEED_KEYS as readonly string[]).includes(value)
}

export const GENDERS: Gender[] = ['men', 'women']

export function isGender(value: unknown): value is Gender {
  return value === 'men' || value === 'women'
}

export function handleize(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

// The buy link of one fit, or of a tech without fits when fit is null. Public data holds one link
// per fit already chosen by the buy switch, admin data one per fit and channel.
export function techLink(tech: Tech, fit: string | null, channel?: Channel): TechLink | undefined {
  return tech.links.find((link) => link.fit === fit && (!channel || link.channel === channel))
}

export function whatsappUrl(message: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`
}

export function techName(name: string): string {
  return `${name}™`
}

export function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

export function sizeChartKey(techKey: string, fit: string | null): string {
  return fit ? `${techKey}-${handleize(fit)}` : techKey
}

// crypto.randomUUID only exists on HTTPS, and the LAN deployment runs on plain HTTP.
export function newUuid(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}
