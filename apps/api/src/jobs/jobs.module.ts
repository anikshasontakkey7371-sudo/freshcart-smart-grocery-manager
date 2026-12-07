import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { NotificationsModule } from '../notifications/notifications.module';
import { ALERTS_QUEUE, JobsService } from './jobs.service';
import { JobsProcessor } from './jobs.processor';
import { JobsController } from './jobs.controller';

@Module({
  imports: [
    BullModule.registerQueue({ name: ALERTS_QUEUE }),
    NotificationsModule,
  ],
  controllers: [JobsController],
  providers: [JobsService, JobsProcessor],
  exports: [JobsService],
})
export class JobsModule {}
