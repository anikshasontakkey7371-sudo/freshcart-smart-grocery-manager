import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { HouseholdGuard } from '../common/guards/household.guard';
import { SuggestionsService } from './suggestions.service';

@Controller('households/:householdId/suggestions')
@UseGuards(JwtAuthGuard, HouseholdGuard)
export class SuggestionsController {
  constructor(private readonly suggestionsService: SuggestionsService) {}

  @Get()
  getSuggestions(@Param('householdId') householdId: string) {
    return this.suggestionsService.getSuggestions(householdId);
  }
}
