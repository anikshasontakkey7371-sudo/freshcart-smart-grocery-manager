import { Controller, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { HouseholdGuard } from '../common/guards/household.guard';
import { JobsService } from './jobs.service';

@Controller('households/:householdId/jobs')
@UseGuards(JwtAuthGuard, HouseholdGuard)
export class JobsController {
  constructor(private readonly jobsService: JobsService) {}

  @Post('run-check')
  runCheck(@Param('householdId') householdId: string) {
    return this.jobsService.runHouseholdAlerts(householdId);
  }
}
