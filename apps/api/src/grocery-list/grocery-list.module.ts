import { Module } from '@nestjs/common';
import { GroceryListController } from './grocery-list.controller';
import { GroceryListService } from './grocery-list.service';

@Module({
  controllers: [GroceryListController],
  providers: [GroceryListService],
  exports: [GroceryListService],
})
export class GroceryListModule {}
