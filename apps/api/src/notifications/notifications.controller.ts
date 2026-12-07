import { Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { HouseholdGuard } from '../common/guards/household.guard';
import { NotificationsService } from './notifications.service';

@Controller('households/:householdId/notifications')
@UseGuards(JwtAuthGuard, HouseholdGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  list(@Param('householdId') householdId: string) {
    return this.notificationsService.list(householdId);
  }

  @Patch(':notificationId/read')
  markRead(
    @Param('householdId') householdId: string,
    @Param('notificationId') notificationId: string,
  ) {
    return this.notificationsService.markRead(householdId, notificationId);
  }

  @Post('read-all')
  markAllRead(@Param('householdId') householdId: string) {
    return this.notificationsService.markAllRead(householdId);
  }
}
