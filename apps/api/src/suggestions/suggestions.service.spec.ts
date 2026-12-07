import { SuggestionsService } from './suggestions.service';

describe('SuggestionsService', () => {
  let service: SuggestionsService;
  let prisma: any;

  beforeEach(() => {
    prisma = {
      item: { findMany: jest.fn() },
    };
    service = new SuggestionsService(prisma);
  });

  it('detects low stock, expiring soon, and expired lots', async () => {
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;

    prisma.item.findMany.mockResolvedValue([
      {
        id: 'item-1',
        name: 'Greek Yogurt',
        category: 'Dairy',
        preferredAisle: 'Dairy & Chilled',
        minStock: 2,
        defaultUnit: 'PACK',
        inventoryLots: [
          { id: 'lot-exp', purchasedQuantity: 1, consumedQuantity: 0, unit: 'PACK', expiryDate: new Date(now - 2 * day) },
          { id: 'lot-soon', purchasedQuantity: 1, consumedQuantity: 0, unit: 'PACK', expiryDate: new Date(now + 2 * day) },
        ],
        consumptionLogs: [],
      },
      {
        id: 'item-2',
        name: 'Olive Oil',
        category: 'Oils',
        preferredAisle: 'Oils & Spices',
        minStock: 500,
        defaultUnit: 'ML',
        inventoryLots: [
          { id: 'lot-oil', purchasedQuantity: 200, consumedQuantity: 100, unit: 'ML', expiryDate: new Date(now + 60 * day) },
        ],
        consumptionLogs: [],
      },
    ]);

    const res = await service.getSuggestions('hh-1');
    expect(res.expired).toHaveLength(1);
    expect(res.expiringSoon).toHaveLength(1);
    expect(res.lowStock).toHaveLength(1);
    expect(res.lowStock[0].name).toBe('Olive Oil');
    expect(res.lowStock[0].suggestedRestockQuantity).toBe(500);
  });
});
