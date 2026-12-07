import { InventoryService } from './inventory.service';
import { BadRequestException } from '@nestjs/common';

describe('InventoryService', () => {
  let service: InventoryService;
  let prisma: any;

  beforeEach(() => {
    prisma = {
      item: { findFirst: jest.fn(), findMany: jest.fn() },
      inventoryLot: { findMany: jest.fn(), update: jest.fn() },
      consumptionLog: { create: jest.fn() },
    };
    service = new InventoryService(prisma);
  });

  it('calculates available stock correctly across multiple lots', async () => {
    prisma.item.findMany.mockResolvedValue([
      {
        id: 'item-1',
        name: 'Whole Milk',
        minStock: 2,
        defaultUnit: 'L',
        inventoryLots: [
          { id: 'lot-1', purchasedQuantity: 2, consumedQuantity: 1.5, expiryDate: new Date('2026-12-10') },
          { id: 'lot-2', purchasedQuantity: 1, consumedQuantity: 0, expiryDate: new Date('2026-12-14') },
        ],
      },
    ]);

    const result = await service.listInventory('hh-1');
    expect(result[0].totalAvailable).toBe(1.5);
    expect(result[0].isLowStock).toBe(true);
    expect(result[0].nextExpiry).toEqual(new Date('2026-12-10'));
  });

  it('consumes inventory using FIFO (earliest expiry first)', async () => {
    prisma.item.findFirst.mockResolvedValue({ id: 'item-1', defaultUnit: 'L' });
    prisma.inventoryLot.findMany.mockResolvedValue([
      { id: 'lot-1', purchasedQuantity: 2, consumedQuantity: 1 },
      { id: 'lot-2', purchasedQuantity: 2, consumedQuantity: 0 },
    ]);

    await service.consumeItemFifo('hh-1', 'item-1', 'user-1', { quantity: 1.5 });

    expect(prisma.inventoryLot.update).toHaveBeenNthCalledWith(1, {
      where: { id: 'lot-1' },
      data: { consumedQuantity: 2 },
    });
    expect(prisma.inventoryLot.update).toHaveBeenNthCalledWith(2, {
      where: { id: 'lot-2' },
      data: { consumedQuantity: 0.5 },
    });
    expect(prisma.consumptionLog.create).toHaveBeenCalled();
  });

  it('throws BadRequestException when consuming more than available', async () => {
    prisma.item.findFirst.mockResolvedValue({ id: 'item-1', defaultUnit: 'L' });
    prisma.inventoryLot.findMany.mockResolvedValue([
      { id: 'lot-1', purchasedQuantity: 1, consumedQuantity: 0.5 },
    ]);

    await expect(
      service.consumeItemFifo('hh-1', 'item-1', 'user-1', { quantity: 1 }),
    ).rejects.toThrow(BadRequestException);
  });
});
