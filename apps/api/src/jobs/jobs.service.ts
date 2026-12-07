import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { NotificationType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

export const ALERTS_QUEUE = 'grocery-alerts';

@Injectable()
export class JobsService implements OnModuleInit {
  private readonly logger = new Logger(JobsService.name);

  constructor(
    @InjectQueue(ALERTS_QUEUE) private readonly alertsQueue: Queue,
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async onModuleInit() {
    try {
      const tz = process.env.TZ || 'Asia/Kolkata';
      await this.alertsQueue.add(
        'daily-7am-check',
        {},
        {
          repeat: {
            pattern: '0 7 * * *',
            tz,
          },
          removeOnComplete: true,
          removeOnFail: 50,
        },
      );
      this.logger.log(`Scheduled daily 7 AM grocery check (tz: ${tz})`);
    } catch (err) {
      this.logger.warn(`BullMQ Redis unavailable at startup; skipping repeatable job registration: ${err}`);
    }
  }

  async runHouseholdAlerts(householdId: string) {
    const todayKey = new Date().toISOString().split('T')[0];
    const items = await this.prisma.item.findMany({
      where: { householdId },
      include: { inventoryLots: true },
    });

    const now = new Date();
    let lowStockCount = 0;
    let expiryCount = 0;

    for (const item of items) {
      let totalAvailable = 0;
      for (const lot of item.inventoryLots) {
        const available = Math.max(0, lot.purchasedQuantity - lot.consumedQuantity);
        totalAvailable += available;

        if (available > 0 && lot.expiryDate) {
          const daysRemaining = Math.ceil((lot.expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
          if (daysRemaining < 0) {
            expiryCount++;
            await this.notificationsService.createIfNotExists({
              householdId,
              type: NotificationType.EXPIRED,
              title: `${item.name} has expired`,
              message: `${available} ${lot.unit} of ${item.name} expired ${Math.abs(daysRemaining)} day(s) ago.`,
              dedupeKey: `expired-${lot.id}-${todayKey}`,
            });
          } else if (daysRemaining <= 3) {
            expiryCount++;
            await this.notificationsService.createIfNotExists({
              householdId,
              type: NotificationType.EXPIRY_SOON,
              title: `${item.name} expiring soon`,
              message: `${available} ${lot.unit} of ${item.name} expires in ${daysRemaining} day(s).`,
              dedupeKey: `expiring-${lot.id}-${todayKey}`,
            });
          }
        }
      }

      if (totalAvailable < item.minStock) {
        lowStockCount++;
        await this.notificationsService.createIfNotExists({
          householdId,
          type: NotificationType.LOW_STOCK,
          title: `Low stock: ${item.name}`,
          message: `Only ${totalAvailable} ${item.defaultUnit} left (minimum ${item.minStock} ${item.defaultUnit}).`,
          dedupeKey: `lowstock-${item.id}-${todayKey}`,
        });
      }
    }

    if (lowStockCount > 0 || expiryCount > 0) {
      await this.notificationsService.createIfNotExists({
        householdId,
        type: NotificationType.RESTOCK_SUMMARY,
        title: `Daily Restock Summary`,
        message: `${lowStockCount} item(s) running low and ${expiryCount} lot(s) expiring/expired.`,
        dedupeKey: `summary-${todayKey}`,
      });
    }

    return { lowStockCount, expiryCount };
  }
}
