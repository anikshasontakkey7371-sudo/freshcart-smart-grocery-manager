import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { HouseholdGuard } from '../common/guards/household.guard';
import { CurrentUser, AuthUser } from '../common/decorators/current-user.decorator';
import { InventoryService } from './inventory.service';
import { ConsumeItemDto, CreateItemDto, CreateLotDto, UpdateItemDto, UpdateLotDto } from './dto/inventory.dto';

@Controller('households/:householdId/inventory')
@UseGuards(JwtAuthGuard, HouseholdGuard)
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get()
  list(
    @Param('householdId') householdId: string,
    @Query('search') search?: string,
    @Query('category') category?: string,
    @Query('aisle') aisle?: string,
  ) {
    return this.inventoryService.listInventory(householdId, { search, category, aisle });
  }

  @Post('items')
  createItem(@Param('householdId') householdId: string, @Body() dto: CreateItemDto) {
    return this.inventoryService.createItem(householdId, dto);
  }

  @Patch('items/:itemId')
  updateItem(
    @Param('householdId') householdId: string,
    @Param('itemId') itemId: string,
    @Body() dto: UpdateItemDto,
  ) {
    return this.inventoryService.updateItem(householdId, itemId, dto);
  }

  @Delete('items/:itemId')
  deleteItem(@Param('householdId') householdId: string, @Param('itemId') itemId: string) {
    return this.inventoryService.deleteItem(householdId, itemId);
  }

  @Post('items/:itemId/consume')
  consumeItem(
    @Param('householdId') householdId: string,
    @Param('itemId') itemId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: ConsumeItemDto,
  ) {
    return this.inventoryService.consumeItemFifo(householdId, itemId, user.id, dto);
  }

  @Post('lots')
  addLot(@Param('householdId') householdId: string, @Body() dto: CreateLotDto) {
    return this.inventoryService.addLot(householdId, dto);
  }

  @Patch('lots/:lotId')
  updateLot(
    @Param('householdId') householdId: string,
    @Param('lotId') lotId: string,
    @Body() dto: UpdateLotDto,
  ) {
    return this.inventoryService.updateLot(householdId, lotId, dto);
  }

  @Delete('lots/:lotId')
  deleteLot(@Param('householdId') householdId: string, @Param('lotId') lotId: string) {
    return this.inventoryService.deleteLot(householdId, lotId);
  }
}
