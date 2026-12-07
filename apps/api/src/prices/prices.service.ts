import { Injectable, NotFoundException } from '@nestjs/common';
import { Unit } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePriceDto } from './dto/prices.dto';

@Injectable()
export class PricesService {
  constructor(private readonly prisma: PrismaService) {}

  async recordPrice(householdId: string, dto: CreatePriceDto) {
    const item = await this.prisma.item.findFirst({ where: { id: dto.itemId, householdId } });
    if (!item) throw new NotFoundException('Product not found');

    return this.prisma.priceHistory.create({
      data: {
        householdId,
        itemId: dto.itemId,
        storeName: dto.storeName,
        price: dto.price,
        currency: dto.currency || 'INR',
        quantity: dto.quantity ?? 1,
        unit: dto.unit || item.defaultUnit || Unit.PIECE,
        recordedAt: dto.recordedAt ? new Date(dto.recordedAt) : new Date(),
      },
      include: { item: true },
    });
  }

  async listPriceInsights(householdId: string) {
    const items = await this.prisma.item.findMany({
      where: { householdId },
      include: {
        priceHistory: {
          orderBy: { recordedAt: 'desc' },
          take: 5,
        },
      },
      orderBy: { name: 'asc' },
    });

    return items
      .filter((item) => item.priceHistory.length > 0)
      .map((item) => {
        const latest = item.priceHistory[0];
        const previous = item.priceHistory[1];
        let trend: 'up' | 'down' | 'stable' = 'stable';
        let changePercent = 0;

        if (previous && previous.price > 0) {
          const diff = latest.price - previous.price;
          changePercent = Number(((diff / previous.price) * 100).toFixed(1));
          if (diff > 0.01) trend = 'up';
          else if (diff < -0.01) trend = 'down';
        }

        return {
          itemId: item.id,
          name: item.name,
          category: item.category,
          latestPrice: latest.price,
          currency: latest.currency,
          latestStore: latest.storeName,
          trend,
          changePercent,
          history: [...item.priceHistory].reverse(),
        };
      });
  }
}
