import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';
import { ALERTS_QUEUE, JobsService } from './jobs.service';

@Processor(ALERTS_QUEUE)
export class JobsProcessor extends WorkerHost {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jobsService: JobsService,
  ) {
    super();
  }

  async process(_job: Job) {
    const households = await this.prisma.household.findMany({ select: { id: true } });
    for (const household of households) {
      await this.jobsService.runHouseholdAlerts(household.id);
    }
    return { processedHouseholds: households.length };
  }
}
