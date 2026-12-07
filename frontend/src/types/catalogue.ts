export type CollectionId = 'chaniya-choli' | 'traditional-jackets' | 'traditional-jewellery';

export type CraftMotifId = 'mirror-work' | 'bandhani' | 'ajrakh' | 'gota-patti';

export interface ChaniyaCholiStyle {
  id: string;
  name: string;
  slug: string;
  silhouetteGroup: 'Heritage Craft' | 'Structured & Layered' | 'Contemporary Drape';
  motifPreview: CraftMotifId;
}

export interface CollectionOverview {
  id: CollectionId;
  name: string;
  slug: CollectionId;
  subtitle: string;
  description: string;
  styleCountLabel: string;
  placeholderLabel: string;
  motif: CraftMotifId | 'jacket-brocade' | 'kundan-jewellery';
}

export interface CraftStory {
  id: CraftMotifId;
  title: string;
  eyebrow: string;
  summary: string;
  tactileFocus: string;
  accentHex: string;
  swatchPattern: 'mirror' | 'bandhani' | 'ajrakh' | 'gota';
}

export interface PlaceholderProductSlot {
  id: string;
  title: string;
  collectionName: string;
  styleLabel: string;
  motif: CraftMotifId | 'jacket-brocade' | 'kundan-jewellery';
  statusLabel: string;
  priceLabel: string;
}

export type StorefrontViewState = 'ready' | 'loading' | 'empty' | 'error';

export interface ApiHealthResponse {
  status: string;
  service: string;
  phase: string;
  database: 'connected' | 'unconfigured' | 'unreachable';
  timestamp: string;
}
