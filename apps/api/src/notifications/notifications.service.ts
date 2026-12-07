import { Injectable } from '@nestjs/common';
import { NotificationType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(householdId: string) {
    return this.prisma.notification.findMany({
      where: { householdId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async markRead(householdId: string, notificationId: string) {
    return this.prisma.notification.update({
      where: { id: notificationId, householdId },
      data: { isRead: true },
    });
  }

  async markAllRead(householdId: string) {
    await this.prisma.notification.updateMany({
      where: { householdId, isRead: false },
      data: { isRead: true },
    });
    return { updated: true };
  }

  async createIfNotExists(data: {
    householdId: string;
    userId?: string;
    type: NotificationType;
    title: string;
    message: string;
    dedupeKey: string;
  }) {
    return this.prisma.notification.upsert({
      where: {
        householdId_dedupeKey: {
          householdId: data.householdId,
          dedupeKey: data.dedupeKey,
        },
      },
      update: {},
      create: data,
    });
  }
}
