import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { HouseholdGuard } from '../common/guards/household.guard';
import { RecipesService } from './recipes.service';
import { CreateRecipeDto } from './dto/recipes.dto';

@Controller('households/:householdId/recipes')
@UseGuards(JwtAuthGuard, HouseholdGuard)
export class RecipesController {
  constructor(private readonly recipesService: RecipesService) {}

  @Get()
  list(@Param('householdId') householdId: string) {
    return this.recipesService.list(householdId);
  }

  @Post()
  create(@Param('householdId') householdId: string, @Body() dto: CreateRecipeDto) {
    return this.recipesService.create(householdId, dto);
  }

  @Delete(':recipeId')
  delete(@Param('householdId') householdId: string, @Param('recipeId') recipeId: string) {
    return this.recipesService.delete(householdId, recipeId);
  }

  @Get(':recipeId/missing')
  getMissing(@Param('householdId') householdId: string, @Param('recipeId') recipeId: string) {
    return this.recipesService.getMissingIngredients(householdId, recipeId);
  }

  @Post(':recipeId/add-to-list/:listId')
  addToList(
    @Param('householdId') householdId: string,
    @Param('recipeId') recipeId: string,
    @Param('listId') listId: string,
  ) {
    return this.recipesService.addMissingToGroceryList(householdId, recipeId, listId);
  }
}
