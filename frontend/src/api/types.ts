export type Gender = 'men' | 'women'
// Where a buy button leads, the API says it per link so the label can follow (FR-154)
export type Channel = 'shopee' | 'shopify'

export interface Tech {
  key: string
  name: string
  family: string
  generation: number
  needs: string[]
  tagline: string
  sub: string
  description: string
  chips: string[]
  fits: string[]
  technology_label: string
  on_rack: boolean
  visible: boolean
  sort: number
  genders: Gender[]
  // The Lab data from the store (FR-167). Empty strings and lists mean the store has none.
  partner: string
  badge: string
  logo_suffix: string
  // One sentence for the Produk card, the same in both languages
  summary: string
  color_light: string
  color_dark: string
  status: 'ok' | 'usulan' | 'draft'
  material: string
  weight: string
  // Cuts as the store lists them, for the spec. fits drives the buy links and size charts.
  cuts: string[]
  metrics: TechMetric[]
  metric_comparator: string
  scores: TechScore[]
  score_comparator: string
  structure: { layer: string; note: string }[]
  features: { name: string; note: string }[]
  // Buy links in fit order. fit null is the one link of a tech without fits. The public API sends
  // one per fit chosen by the buy switch, the admin API every stored link of both channels.
  links: TechLink[]
}

export interface TechMetric {
  value: string
  label: string
  note: string
}

export interface TechScore {
  name: string
  base: number
  tech: number
}

export interface TechLink {
  fit: string | null
  url: string
  channel: Channel
}

export interface Collab {
  key: string
  name: string
  available: boolean
  sort: number
  genders: Gender[]
  // Chosen by the buy switch, null when neither channel has a link
  url: string | null
  channel: Channel | null
}

export interface AdminCollab {
  key: string
  name: string
  available: boolean
  sort: number
  genders: Gender[]
  url: string | null
  url_shopify: string | null
}

export interface LabStats {
  systems: number
  on_rack: number
}

export interface ImageSet {
  src: string
  srcset: string
  width: number
  height: number
}

export interface GalleryItem {
  id: string
  category: string
  alt: string
  caption: string
  image: ImageSet
}

export interface AdminGalleryItem extends GalleryItem {
  // Optional English text, empty means the English site shows alt and caption (FR-115)
  alt_en: string
  caption_en: string
  visible: boolean
  sort: number
  created_at: string
}

export type TestimonialSource = 'shopee' | 'tiktok_shop'

export interface Testimonial {
  id: string
  source: TestimonialSource
  review_date: string
  tech_key: string | null
  rating: number | null
  transcript: string
  // Language the buyer wrote in, transcripts are never translated (FR-115)
  lang: 'id' | 'en'
  image: ImageSet
}

export interface AdminTestimonial extends Testimonial {
  blurred_confirmed: boolean
  published: boolean
  created_at: string
}

export interface SizeChart {
  key: string
  title: string
  rows: string
  note: string
  updated_at: string
}

export type InquiryKind = 'wholesale' | 'collaboration'
export type InquiryStatus = 'new' | 'contacted' | 'done' | 'spam'

export interface InquiryInput {
  kind: InquiryKind
  name: string
  org: string
  city: string
  phone: string
  email: string
  channels: string
  techs: string[]
  quantity_note: string
  message: string
  consent: boolean
  website: string
}

export interface Inquiry {
  id: string
  code: string
  kind: InquiryKind
  name: string
  org: string
  city: string
  phone: string
  email: string
  channels: string
  techs: string[]
  quantity_note: string
  message: string
  consent_at: string
  status: InquiryStatus
  created_at: string
}

export interface AuditEntry {
  id: number
  action: string
  entity: string
  entity_id: string
  at: string
  username: string | null
}

// FR-125: the password gate, as the admin settings page shows it
export interface GateSetting {
  enabled: boolean
  updated_at: string
  updated_by: string | null
}

export interface ChannelSetting {
  channel: Channel
  updated_at: string
  updated_by: string | null
}

export interface HostSetting {
  host: string
  updated_at: string
  updated_by: string | null
}

export interface SiteSettings {
  password_gate: GateSetting
  buy_channel: ChannelSetting
  shopify_host: HostSetting
}

export interface ShopifyMissing {
  techs: number
  collabs: number
  total: number
}

export interface AdminSession {
  username: string
  csrf_token: string
}
