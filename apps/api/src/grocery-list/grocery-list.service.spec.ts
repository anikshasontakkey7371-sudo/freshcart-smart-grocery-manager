import { GroceryListService } from './grocery-list.service';

describe('GroceryListService', () => {
  let service: GroceryListService;
  let prisma: any;

  beforeEach(() => {
    prisma = {
      groceryList: { findFirst: jest.fn() },
      item: { findFirst: jest.fn() },
      groceryEntry: { findFirst: jest.fn(), update: jest.fn(), create: jest.fn() },
    };
    service = new GroceryListService(prisma);
  });

  it('merges duplicate unpurchased entries instead of creating duplicates', async () => {
    prisma.groceryList.findFirst.mockResolvedValue({ id: 'list-1' });
    prisma.item.findFirst.mockResolvedValue({ id: 'item-1', category: 'Dairy', preferredAisle: 'Dairy', defaultUnit: 'L' });
    prisma.groceryEntry.findFirst.mockResolvedValue({ id: 'entry-1', quantity: 1 });
    prisma.groceryEntry.update.mockResolvedValue({ id: 'entry-1', quantity: 3 });

    const res = await service.addEntry('hh-1', 'list-1', { itemId: 'item-1', quantity: 2 });
    expect(res.quantity).toBe(3);
    expect(prisma.groceryEntry.create).not.toHaveBeenCalled();
  });
});
