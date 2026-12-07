import { Router } from 'express';
import { checkDatabaseHealth } from '../../lib/prisma.js';

export const healthRouter = Router();

healthRouter.get('/health', async (_req, res) => {
  const database = await checkDatabaseHealth();
  res.json({
    status: 'ok',
    service: 'heritage-vastra-api',
    phase: 'Phase 0 & Phase 1 Foundation',
    database,
    timestamp: new Date().toISOString(),
  });
});

healthRouter.get('/meta/taxonomy', (_req, res) => {
  res.json({
    brand: 'HERITAGE VASTRA',
    tagline: 'Tradition Woven Into Elegance.',
    collections: [
      {
        id: 'chaniya-choli',
        name: 'Chaniya Choli',
        slug: 'chaniya-choli',
        styleCount: 16,
        styles: [
          'Kutchi Mirror Work Chaniya Choli',
          'Bandhani Chaniya Choli',
          'Patchwork Chaniya Choli',
          'Leheriya Chaniya Choli',
          'Gamthi Work Chaniya Choli',
          'Ajrakh Print Chaniya Choli',
          'Ruffle Chaniya Choli',
          'Umbrella Cut Chaniya Choli',
          'Double Layer Chaniya Choli',
          'Peplum Style Chaniya Choli',
          'Cape Style Chaniya Choli',
          'Indo-Western Chaniya Choli',
          'Frill Work Chaniya Choli',
          'Floral Print Chaniya Choli',
          'Gota Patti Chaniya Choli',
          'Zari Work Chaniya Choli',
        ],
      },
      {
        id: 'traditional-jackets',
        name: 'Traditional Jackets',
        slug: 'traditional-jackets',
        styleCount: null,
        styles: [],
      },
      {
        id: 'traditional-jewellery',
        name: 'Traditional Jewellery',
        slug: 'traditional-jewellery',
        styleCount: null,
        styles: [],
      },
    ],
    catalogueStatus: 'pending_phase_2_seed_and_verified_inventory',
  });
});
