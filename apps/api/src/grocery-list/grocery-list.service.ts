import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { GrocerySource, Unit } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AddGroceryEntryDto, CreateGroceryListDto, UpdateGroceryEntryDto } from './dto/grocery-list.dto';

@Injectable()
export class GroceryListService {
  constructor(private readonly prisma: PrismaService) {}

  async listGroceryLists(householdId: string) {
    return this.prisma.groceryList.findMany({
      where: { householdId, isArchived: false },
      include: {
        entries: {
          include: { item: true },
          orderBy: [{ isPurchased: 'asc' }, { aisle: 'asc' }, { createdAt: 'desc' }],
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createList(householdId: string, userId: string, dto: CreateGroceryListDto) {
    return this.prisma.groceryList.create({
      data: {
        householdId,
        name: dto.name,
        description: dto.description || null,
        createdById: userId,
      },
      include: { entries: true },
    });
  }

  async deleteList(householdId: string, listId: string) {
    const list = await this.prisma.groceryList.findFirst({ where: { id: listId, householdId } });
    if (!list) throw new NotFoundException('Grocery list not found');
    await this.prisma.groceryList.delete({ where: { id: listId } });
    return { deleted: true };
  }

  async addEntry(householdId: string, listId: string, dto: AddGroceryEntryDto) {
    const list = await this.prisma.groceryList.findFirst({ where: { id: listId, householdId } });
    if (!list) throw new NotFoundException('Grocery list not found');

    if (!dto.itemId && !dto.customName) {
      throw new BadRequestException('Either itemId or customName is required');
    }

    let item = null as any;
    if (dto.itemId) {
      item = await this.prisma.item.findFirst({ where: { id: dto.itemId, householdId } });
      if (!item) throw new NotFoundException('Product not found');
    }

    // Prevent accidental duplicate unpurchased entries for the same item
    const existing = await this.prisma.groceryEntry.findFirst({
      where: {
        listId,
        isPurchased: false,
        ...(dto.itemId ? { itemId: dto.itemId } : { customName: dto.customName }),
      },
    });

    if (existing) {
      return this.prisma.groceryEntry.update({
        where: { id: existing.id },
        data: {
          quantity: Number((existing.quantity + dto.quantity).toFixed(3)),
        },
        include: { item: true },
      });
    }

    return this.prisma.groceryEntry.create({
      data: {
        listId,
        itemId: dto.itemId || null,
        customName: dto.customName || null,
        category: dto.category || item?.category || 'Pantry',
        aisle: dto.aisle || item?.preferredAisle || 'General',
        quantity: dto.quantity,
        unit: dto.unit || item?.defaultUnit || Unit.PIECE,
        source: dto.source || GrocerySource.MANUAL,
        notes: dto.notes || null,
      },
      include: { item: true },
    });
  }

  async updateEntry(householdId: string, listId: string, entryId: string, dto: UpdateGroceryEntryDto) {
    const list = await this.prisma.groceryList.findFirst({ where: { id: listId, householdId } });
    if (!list) throw new NotFoundException('Grocery list not found');

    const entry = await this.prisma.groceryEntry.findFirst({ where: { id: entryId, listId } });
    if (!entry) throw new NotFoundException('Grocery entry not found');

    return this.prisma.groceryEntry.update({
      where: { id: entryId },
      data: {
        ...dto,
        purchasedAt:
          dto.isPurchased === true ? new Date() : dto.isPurchased === false ? null : undefined,
      },
      include: { item: true },
    });
  }

  async deleteEntry(householdId: string, listId: string, entryId: string) {
    const list = await this.prisma.groceryList.findFirst({ where: { id: listId, householdId } });
    if (!list) throw new NotFoundException('Grocery list not found');

    await this.prisma.groceryEntry.delete({ where: { id: entryId, listId } });
    return { deleted: true };
  }
}
