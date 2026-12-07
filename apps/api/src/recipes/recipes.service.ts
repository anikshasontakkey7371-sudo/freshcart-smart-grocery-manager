import { Injectable, NotFoundException } from '@nestjs/common';
import { GrocerySource } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateRecipeDto } from './dto/recipes.dto';

@Injectable()
export class RecipesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(householdId: string) {
    return this.prisma.recipe.findMany({
      where: { householdId },
      include: {
        ingredients: {
          include: { item: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(householdId: string, dto: CreateRecipeDto) {
    return this.prisma.recipe.create({
      data: {
        householdId,
        name: dto.name,
        description: dto.description || null,
        servings: dto.servings ?? 2,
        prepMinutes: dto.prepMinutes ?? null,
        instructions: dto.instructions || null,
        ingredients: {
          create: dto.ingredients.map((ing) => ({
            itemId: ing.itemId || null,
            customName: ing.customName || null,
            quantity: ing.quantity,
            unit: ing.unit,
          })),
        },
      },
      include: {
        ingredients: { include: { item: true } },
      },
    });
  }

  async delete(householdId: string, recipeId: string) {
    const existing = await this.prisma.recipe.findFirst({ where: { id: recipeId, householdId } });
    if (!existing) throw new NotFoundException('Recipe not found');
    await this.prisma.recipe.delete({ where: { id: recipeId } });
    return { deleted: true };
  }

  async getMissingIngredients(householdId: string, recipeId: string) {
    const recipe = await this.prisma.recipe.findFirst({
      where: { id: recipeId, householdId },
      include: {
        ingredients: {
          include: {
            item: {
              include: { inventoryLots: true },
            },
          },
        },
      },
    });
    if (!recipe) throw new NotFoundException('Recipe not found');

    return recipe.ingredients.map((ing) => {
      const available = ing.item
        ? ing.item.inventoryLots.reduce(
            (sum, lot) => sum + Math.max(0, lot.purchasedQuantity - lot.consumedQuantity),
            0,
          )
        : 0;
      const missingQuantity = Math.max(0, Number((ing.quantity - available).toFixed(3)));
      return {
        ingredientId: ing.id,
        itemId: ing.itemId,
        name: ing.item?.name || ing.customName || 'Unknown',
        requiredQuantity: ing.quantity,
        availableQuantity: Number(available.toFixed(3)),
        missingQuantity,
        unit: ing.unit,
        aisle: ing.item?.preferredAisle || 'General',
        category: ing.item?.category || 'Pantry',
      };
    });
  }

  async addMissingToGroceryList(householdId: string, recipeId: string, listId: string) {
    const list = await this.prisma.groceryList.findFirst({ where: { id: listId, householdId } });
    if (!list) throw new NotFoundException('Grocery list not found');

    const missing = await this.getMissingIngredients(householdId, recipeId);
    const toAdd = missing.filter((m) => m.missingQuantity > 0);

    const added: any[] = [];
    for (const m of toAdd) {
      const existing = await this.prisma.groceryEntry.findFirst({
        where: {
          listId,
          isPurchased: false,
          ...(m.itemId ? { itemId: m.itemId } : { customName: m.name }),
        },
      });

      if (existing) {
        const updated = await this.prisma.groceryEntry.update({
          where: { id: existing.id },
          data: { quantity: Number((existing.quantity + m.missingQuantity).toFixed(3)) },
        });
        added.push(updated);
      } else {
        const created = await this.prisma.groceryEntry.create({
          data: {
            listId,
            itemId: m.itemId,
            customName: m.itemId ? null : m.name,
            category: m.category,
            aisle: m.aisle,
            quantity: m.missingQuantity,
            unit: m.unit,
            source: GrocerySource.RECIPE,
          },
        });
        added.push(created);
      }
    }

    return { addedCount: added.length, entries: added };
  }
}
