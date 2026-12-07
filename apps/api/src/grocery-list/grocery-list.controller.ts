import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { HouseholdGuard } from '../common/guards/household.guard';
import { CurrentUser, AuthUser } from '../common/decorators/current-user.decorator';
import { GroceryListService } from './grocery-list.service';
import { AddGroceryEntryDto, CreateGroceryListDto, UpdateGroceryEntryDto } from './dto/grocery-list.dto';

@Controller('households/:householdId/grocery-lists')
@UseGuards(JwtAuthGuard, HouseholdGuard)
export class GroceryListController {
  constructor(private readonly groceryListService: GroceryListService) {}

  @Get()
  list(@Param('householdId') householdId: string) {
    return this.groceryListService.listGroceryLists(householdId);
  }

  @Post()
  create(
    @Param('householdId') householdId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateGroceryListDto,
  ) {
    return this.groceryListService.createList(householdId, user.id, dto);
  }

  @Delete(':listId')
  deleteList(@Param('householdId') householdId: string, @Param('listId') listId: string) {
    return this.groceryListService.deleteList(householdId, listId);
  }

  @Post(':listId/entries')
  addEntry(
    @Param('householdId') householdId: string,
    @Param('listId') listId: string,
    @Body() dto: AddGroceryEntryDto,
  ) {
    return this.groceryListService.addEntry(householdId, listId, dto);
  }

  @Patch(':listId/entries/:entryId')
  updateEntry(
    @Param('householdId') householdId: string,
    @Param('listId') listId: string,
    @Param('entryId') entryId: string,
    @Body() dto: UpdateGroceryEntryDto,
  ) {
    return this.groceryListService.updateEntry(householdId, listId, entryId, dto);
  }

  @Delete(':listId/entries/:entryId')
  deleteEntry(
    @Param('householdId') householdId: string,
    @Param('listId') listId: string,
    @Param('entryId') entryId: string,
  ) {
    return this.groceryListService.deleteEntry(householdId, listId, entryId);
  }
}
