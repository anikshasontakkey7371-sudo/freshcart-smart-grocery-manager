import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ConsumeItemDto, CreateItemDto, CreateLotDto, UpdateItemDto, UpdateLotDto } from './dto/inventory.dto';

@Injectable()
export class InventoryService {
  constructor(private readonly prisma: PrismaService) {}

  async listInventory(householdId: string, filters?: { search?: string; category?: string; aisle?: string }) {
    const items = await this.prisma.item.findMany({
      where: {
        householdId,
        ...(filters?.category ? { category: filters.category } : {}),
        ...(filters?.aisle ? { preferredAisle: filters.aisle } : {}),
        ...(filters?.search
          ? {
              OR: [
                { name: { contains: filters.search, mode: 'insensitive' } },
                { brand: { contains: filters.search, mode: 'insensitive' } },
                { barcode: { contains: filters.search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: {
        inventoryLots: {
          orderBy: [{ expiryDate: 'asc' }, { purchaseDate: 'asc' }],
        },
      },
      orderBy: { name: 'asc' },
    });

    return items.map((item) => {
      const lots = item.inventoryLots.map((lot) => ({
        ...lot,
        availableQuantity: Math.max(0, Number((lot.purchasedQuantity - lot.consumedQuantity).toFixed(3))),
      }));
      const totalAvailable = Number(
        lots.reduce((sum, lot) => sum + lot.availableQuantity, 0).toFixed(3),
      );
      const activeLots = lots.filter((l) => l.availableQuantity > 0);
      const nextExpiry = activeLots.find((l) => l.expiryDate)?.expiryDate || null;

      return {
        ...item,
        inventoryLots: lots,
        totalAvailable,
        isLowStock: totalAvailable < item.minStock,
        nextExpiry,
      };
    });
  }

  async createItem(householdId: string, dto: CreateItemDto) {
    return this.prisma.item.create({
      data: {
        householdId,
        name: dto.name,
        category: dto.category || 'Pantry',
        preferredAisle: dto.preferredAisle || 'General',
        defaultUnit: dto.defaultUnit,
        minStock: dto.minStock ?? 1,
        barcode: dto.barcode || null,
        brand: dto.brand || null,
        notes: dto.notes || null,
      },
    });
  }

  async updateItem(householdId: string, itemId: string, dto: UpdateItemDto) {
    const existing = await this.prisma.item.findFirst({ where: { id: itemId, householdId } });
    if (!existing) throw new NotFoundException('Product not found');
    return this.prisma.item.update({
      where: { id: itemId },
      data: dto,
    });
  }

  async deleteItem(householdId: string, itemId: string) {
    const existing = await this.prisma.item.findFirst({ where: { id: itemId, householdId } });
    if (!existing) throw new NotFoundException('Product not found');
    await this.prisma.item.delete({ where: { id: itemId } });
    return { deleted: true };
  }

  async addLot(householdId: string, dto: CreateLotDto) {
    const item = await this.prisma.item.findFirst({ where: { id: dto.itemId, householdId } });
    if (!item) throw new NotFoundException('Product not found in household');

    const consumed = dto.consumedQuantity ?? 0;
    if (consumed > dto.purchasedQuantity) {
      throw new BadRequestException('Consumed quantity cannot exceed purchased quantity');
    }

    const lot = await this.prisma.inventoryLot.create({
      data: {
        householdId,
        itemId: dto.itemId,
        purchasedQuantity: dto.purchasedQuantity,
        consumedQuantity: consumed,
        unit: dto.unit,
        purchaseDate: dto.purchaseDate ? new Date(dto.purchaseDate) : new Date(),
        expiryDate: dto.expiryDate ? new Date(dto.expiryDate) : null,
        storeName: dto.storeName || null,
        unitPrice: dto.unitPrice ?? null,
        currency: dto.currency || 'INR',
        notes: dto.notes || null,
      },
    });

    if (dto.unitPrice !== undefined && dto.unitPrice !== null) {
      await this.prisma.priceHistory.create({
        data: {
          householdId,
          itemId: dto.itemId,
          storeName: dto.storeName || 'Unknown Store',
          price: dto.unitPrice,
          currency: dto.currency || 'INR',
          quantity: dto.purchasedQuantity,
          unit: dto.unit,
          recordedAt: dto.purchaseDate ? new Date(dto.purchaseDate) : new Date(),
        },
      });
    }

    return lot;
  }

  async updateLot(householdId: string, lotId: string, dto: UpdateLotDto) {
    const lot = await this.prisma.inventoryLot.findFirst({ where: { id: lotId, householdId } });
    if (!lot) throw new NotFoundException('Inventory lot not found');

    const purchased = dto.purchasedQuantity ?? lot.purchasedQuantity;
    const consumed = dto.consumedQuantity ?? lot.consumedQuantity;
    if (consumed > purchased) {
      throw new BadRequestException('Consumed quantity cannot exceed purchased quantity');
    }

    return this.prisma.inventoryLot.update({
      where: { id: lotId },
      data: {
        ...dto,
        expiryDate: dto.expiryDate ? new Date(dto.expiryDate) : undefined,
      },
    });
  }

  async deleteLot(householdId: string, lotId: string) {
    const lot = await this.prisma.inventoryLot.findFirst({ where: { id: lotId, householdId } });
    if (!lot) throw new NotFoundException('Inventory lot not found');
    await this.prisma.inventoryLot.delete({ where: { id: lotId } });
    return { deleted: true };
  }

  async consumeItemFifo(householdId: string, itemId: string, userId: string, dto: ConsumeItemDto) {
    const item = await this.prisma.item.findFirst({ where: { id: itemId, householdId } });
    if (!item) throw new NotFoundException('Product not found');

    const lots = await this.prisma.inventoryLot.findMany({
      where: { householdId, itemId },
      orderBy: [{ expiryDate: 'asc' }, { purchaseDate: 'asc' }],
    });

    const totalAvailable = lots.reduce(
      (sum, lot) => sum + Math.max(0, lot.purchasedQuantity - lot.consumedQuantity),
      0,
    );
    if (totalAvailable < dto.quantity) {
      throw new BadRequestException(`Insufficient stock. Available: ${totalAvailable} ${item.defaultUnit}`);
    }

    let remainingToConsume = dto.quantity;
    for (const lot of lots) {
      if (remainingToConsume <= 0) break;
      const available = Math.max(0, lot.purchasedQuantity - lot.consumedQuantity);
      if (available <= 0) continue;

      const take = Math.min(available, remainingToConsume);
      await this.prisma.inventoryLot.update({
        where: { id: lot.id },
        data: { consumedQuantity: Number((lot.consumedQuantity + take).toFixed(3)) },
      });
      remainingToConsume = Number((remainingToConsume - take).toFixed(3));
    }

    await this.prisma.consumptionLog.create({
      data: {
        householdId,
        itemId,
        userId,
        quantity: dto.quantity,
        unit: item.defaultUnit,
      },
    });

    return { consumed: dto.quantity, unit: item.defaultUnit };
  }
}
