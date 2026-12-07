import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { HouseholdGuard } from '../common/guards/household.guard';
import { PricesService } from './prices.service';
import { CreatePriceDto } from './dto/prices.dto';

@Controller('households/:householdId/prices')
@UseGuards(JwtAuthGuard, HouseholdGuard)
export class PricesController {
  constructor(private readonly pricesService: PricesService) {}

  @Get()
  list(@Param('householdId') householdId: string) {
    return this.pricesService.listPriceInsights(householdId);
  }

  @Post()
  record(@Param('householdId') householdId: string, @Body() dto: CreatePriceDto) {
    return this.pricesService.recordPrice(householdId, dto);
  }
}
