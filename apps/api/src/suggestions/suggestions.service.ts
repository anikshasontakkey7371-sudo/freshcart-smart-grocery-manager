import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SuggestionsService {
  constructor(private readonly prisma: PrismaService) {}

  async getSuggestions(householdId: string) {
    const items = await this.prisma.item.findMany({
      where: { householdId },
      include: {
        inventoryLots: true,
        consumptionLogs: {
          where: {
            consumedAt: {
              gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
            },
          },
        },
      },
    });

    const now = new Date();
    const lowStock: any[] = [];
    const expiringSoon: any[] = [];
    const expired: any[] = [];
    const usagePredictions: any[] = [];

    for (const item of items) {
      let totalAvailable = 0;
      for (const lot of item.inventoryLots) {
        const available = Math.max(0, lot.purchasedQuantity - lot.consumedQuantity);
        totalAvailable += available;

        if (available > 0 && lot.expiryDate) {
          const diffMs = lot.expiryDate.getTime() - now.getTime();
          const daysRemaining = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
          if (daysRemaining < 0) {
            expired.push({
              lotId: lot.id,
              itemId: item.id,
              name: item.name,
              availableQuantity: Number(available.toFixed(3)),
              unit: lot.unit,
              expiryDate: lot.expiryDate,
              daysOverdue: Math.abs(daysRemaining),
            });
          } else if (daysRemaining <= 5) {
            expiringSoon.push({
              lotId: lot.id,
              itemId: item.id,
              name: item.name,
              availableQuantity: Number(available.toFixed(3)),
              unit: lot.unit,
              expiryDate: lot.expiryDate,
              daysRemaining,
              recommendation: `Consume ${available} ${lot.unit} of ${item.name} within ${daysRemaining} day(s)`,
            });
          }
        }
      }

      totalAvailable = Number(totalAvailable.toFixed(3));
      if (totalAvailable < item.minStock) {
        const suggestedQty = Number(Math.max(item.minStock - totalAvailable, item.minStock).toFixed(2));
        lowStock.push({
          itemId: item.id,
          name: item.name,
          category: item.category,
          aisle: item.preferredAisle,
          availableQuantity: totalAvailable,
          minStock: item.minStock,
          suggestedRestockQuantity: suggestedQty,
          unit: item.defaultUnit,
        });
      }

      if (item.consumptionLogs.length >= 2) {
        const totalConsumed = item.consumptionLogs.reduce((sum, log) => sum + log.quantity, 0);
        const avgDailyUsage = totalConsumed / 30;
        if (avgDailyUsage > 0 && totalAvailable > 0) {
          const daysUntilEmpty = Math.floor(totalAvailable / avgDailyUsage);
          usagePredictions.push({
            itemId: item.id,
            name: item.name,
            avgDailyUsage: Number(avgDailyUsage.toFixed(3)),
            unit: item.defaultUnit,
            daysUntilEmpty,
            predictedRestockDate: new Date(now.getTime() + daysUntilEmpty * 24 * 60 * 60 * 1000),
          });
        }
      }
    }

    return {
      lowStock,
      expiringSoon: expiringSoon.sort((a, b) => a.daysRemaining - b.daysRemaining),
      expired,
      usagePredictions: usagePredictions.sort((a, b) => a.daysUntilEmpty - b.daysUntilEmpty),
    };
  }
}
