import type {
  ChaniyaCholiStyle,
  CollectionOverview,
  CraftStory,
  PlaceholderProductSlot,
} from '../types/catalogue';

/**
 * Authoritative initial taxonomy from prd.md §6 and phases.md.
 * No invented prices, stock quantities, artisan claims, or fake inventory.
 */
export const CHANIYA_CHOLI_STYLES: ChaniyaCholiStyle[] = [
  {
    id: 'kutchi-mirror-work',
    name: 'Kutchi Mirror Work Chaniya Choli',
    slug: 'kutchi-mirror-work',
    silhouetteGroup: 'Heritage Craft',
    motifPreview: 'mirror-work',
  },
  {
    id: 'bandhani',
    name: 'Bandhani Chaniya Choli',
    slug: 'bandhani',
    silhouetteGroup: 'Heritage Craft',
    motifPreview: 'bandhani',
  },
  {
    id: 'patchwork',
    name: 'Patchwork Chaniya Choli',
    slug: 'patchwork',
    silhouetteGroup: 'Heritage Craft',
    motifPreview: 'mirror-work',
  },
  {
    id: 'leheriya',
    name: 'Leheriya Chaniya Choli',
    slug: 'leheriya',
    silhouetteGroup: 'Heritage Craft',
    motifPreview: 'bandhani',
  },
  {
    id: 'gamthi-work',
    name: 'Gamthi Work Chaniya Choli',
    slug: 'gamthi-work',
    silhouetteGroup: 'Heritage Craft',
    motifPreview: 'mirror-work',
  },
  {
    id: 'ajrakh-print',
    name: 'Ajrakh Print Chaniya Choli',
    slug: 'ajrakh-print',
    silhouetteGroup: 'Heritage Craft',
    motifPreview: 'ajrakh',
  },
  {
    id: 'ruffle',
    name: 'Ruffle Chaniya Choli',
    slug: 'ruffle',
    silhouetteGroup: 'Structured & Layered',
    motifPreview: 'gota-patti',
  },
  {
    id: 'umbrella-cut',
    name: 'Umbrella Cut Chaniya Choli',
    slug: 'umbrella-cut',
    silhouetteGroup: 'Structured & Layered',
    motifPreview: 'ajrakh',
  },
  {
    id: 'double-layer',
    name: 'Double Layer Chaniya Choli',
    slug: 'double-layer',
    silhouetteGroup: 'Structured & Layered',
    motifPreview: 'gota-patti',
  },
  {
    id: 'peplum-style',
    name: 'Peplum Style Chaniya Choli',
    slug: 'peplum-style',
    silhouetteGroup: 'Contemporary Drape',
    motifPreview: 'gota-patti',
  },
  {
    id: 'cape-style',
    name: 'Cape Style Chaniya Choli',
    slug: 'cape-style',
    silhouetteGroup: 'Contemporary Drape',
    motifPreview: 'bandhani',
  },
  {
    id: 'indo-western',
    name: 'Indo-Western Chaniya Choli',
    slug: 'indo-western',
    silhouetteGroup: 'Contemporary Drape',
    motifPreview: 'ajrakh',
  },
  {
    id: 'frill-work',
    name: 'Frill Work Chaniya Choli',
    slug: 'frill-work',
    silhouetteGroup: 'Structured & Layered',
    motifPreview: 'bandhani',
  },
  {
    id: 'floral-print',
    name: 'Floral Print Chaniya Choli',
    slug: 'floral-print',
    silhouetteGroup: 'Contemporary Drape',
    motifPreview: 'ajrakh',
  },
  {
    id: 'gota-patti',
    name: 'Gota Patti Chaniya Choli',
    slug: 'gota-patti',
    silhouetteGroup: 'Heritage Craft',
    motifPreview: 'gota-patti',
  },
  {
    id: 'zari-work',
    name: 'Zari Work Chaniya Choli',
    slug: 'zari-work',
    silhouetteGroup: 'Heritage Craft',
    motifPreview: 'gota-patti',
  },
];

export const COLLECTIONS: CollectionOverview[] = [
  {
    id: 'chaniya-choli',
    name: 'Chaniya Choli',
    slug: 'chaniya-choli',
    subtitle: 'Sixteen Traditional & Contemporary Silhouettes',
    description:
      'Our flagship collection spans heritage craft techniques and modern flared silhouettes—structured for confident browsing once verified studio photography and variants are published.',
    styleCountLabel: '16 planned styles',
    placeholderLabel: 'Editorial Concept · Placeholder Visual',
    motif: 'mirror-work',
  },
  {
    id: 'traditional-jackets',
    name: 'Traditional Jackets',
    slug: 'traditional-jackets',
    subtitle: 'Structured Layering & Embroidered Overpieces',
    description:
      'A dedicated layering collection designed to pair across festive ensembles. Subcategories and product specifications will publish alongside verified catalogue data.',
    styleCountLabel: 'Dedicated collection',
    placeholderLabel: 'Editorial Concept · Placeholder Visual',
    motif: 'jacket-brocade',
  },
  {
    id: 'traditional-jewellery',
    name: 'Traditional Jewellery',
    slug: 'traditional-jewellery',
    subtitle: 'Heirloom-Inspired Adornments & Accents',
    description:
      'Traditional jewellery selected to complement Chaniya Choli and jacket pairings. Individual pieces and authentic imagery arrive in the catalogue release phase.',
    styleCountLabel: 'Dedicated collection',
    placeholderLabel: 'Editorial Concept · Placeholder Visual',
    motif: 'kundan-jewellery',
  },
];

/**
 * Featured craft stories referenced in design.md §7.
 * Written cleanly without unverified fabric percentages, origin claims, or artisan bios.
 */
export const CRAFT_STORIES: CraftStory[] = [
  {
    id: 'mirror-work',
    title: 'Kutchi Mirror Work',
    eyebrow: 'Reflective Geometry',
    summary:
      'Featured in our editorial showcase for crisp geometric borders and light-catching accents designed around festive movement.',
    tactileFocus: 'Framed geometric stitch motifs & contrast border rhythm',
    accentHex: '#641E2B',
    swatchPattern: 'mirror',
  },
  {
    id: 'bandhani',
    title: 'Bandhani',
    eyebrow: 'Tied Dot Rhythm',
    summary:
      'Celebrated for delicate dot-grid repetition and jewel-toned depth across pleated skirts and matching drapes.',
    tactileFocus: 'Fine clustered dot cadence & rich maroon-ivory contrast',
    accentHex: '#7A2535',
    swatchPattern: 'bandhani',
  },
  {
    id: 'ajrakh',
    title: 'Ajrakh',
    eyebrow: 'Architectural Symmetry',
    summary:
      'Defined by structured trellis repeats, medallion motifs, and balanced border framing suited to both classic and Indo-Western cuts.',
    tactileFocus: 'Symmetrical block geometry & rhythmic border bands',
    accentHex: '#35505C',
    swatchPattern: 'ajrakh',
  },
  {
    id: 'gota-patti',
    title: 'Gota Patti',
    eyebrow: 'Metallic Appliqué',
    summary:
      'Highlighted for warm antique-gold ribbon trim, scalloped hems, and luminous ceremonial finishing.',
    tactileFocus: 'Antique-gold ribbon trim & luminous scalloped edging',
    accentHex: '#B89554',
    swatchPattern: 'gota',
  },
];

/**
 * Strictly labelled placeholder slots demonstrating the responsive storefront card grid
 * during Phase 1 (before Phase 2/3 real products, verified prices, and authentic photography).
 */
export const PLACEHOLDER_SHOWCASE_SLOTS: PlaceholderProductSlot[] = [
  {
    id: 'slot-cc-mirror',
    title: 'Kutchi Mirror Work Chaniya Choli',
    collectionName: 'Chaniya Choli',
    styleLabel: 'Placeholder Slot · Style 01 of 16',
    motif: 'mirror-work',
    statusLabel: 'Catalogue Pending',
    priceLabel: 'Price confirmed at launch',
  },
  {
    id: 'slot-cc-bandhani',
    title: 'Bandhani Chaniya Choli',
    collectionName: 'Chaniya Choli',
    styleLabel: 'Placeholder Slot · Style 02 of 16',
    motif: 'bandhani',
    statusLabel: 'Catalogue Pending',
    priceLabel: 'Price confirmed at launch',
  },
  {
    id: 'slot-jacket',
    title: 'Traditional Jacket Showcase',
    collectionName: 'Traditional Jackets',
    styleLabel: 'Placeholder Slot · Collection Preview',
    motif: 'jacket-brocade',
    statusLabel: 'Catalogue Pending',
    priceLabel: 'Price confirmed at launch',
  },
  {
    id: 'slot-jewellery',
    title: 'Traditional Jewellery Showcase',
    collectionName: 'Traditional Jewellery',
    styleLabel: 'Placeholder Slot · Collection Preview',
    motif: 'kundan-jewellery',
    statusLabel: 'Catalogue Pending',
    priceLabel: 'Price confirmed at launch',
  },
];
