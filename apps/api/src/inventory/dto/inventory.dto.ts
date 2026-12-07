import { IsDateString, IsEnum, IsNumber, IsOptional, IsString, Min, MinLength } from 'class-validator';
import { Unit } from '@prisma/client';

export class CreateItemDto {
  @IsString()
  @MinLength(1)
  name: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  preferredAisle?: string;

  @IsOptional()
  @IsEnum(Unit)
  defaultUnit?: Unit;

  @IsOptional()
  @IsNumber()
  @Min(0)
  minStock?: number;

  @IsOptional()
  @IsString()
  barcode?: string;

  @IsOptional()
  @IsString()
  brand?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateItemDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  name?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  preferredAisle?: string;

  @IsOptional()
  @IsEnum(Unit)
  defaultUnit?: Unit;

  @IsOptional()
  @IsNumber()
  @Min(0)
  minStock?: number;

  @IsOptional()
  @IsString()
  barcode?: string;

  @IsOptional()
  @IsString()
  brand?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CreateLotDto {
  @IsString()
  itemId: string;

  @IsNumber()
  @Min(0.001)
  purchasedQuantity: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  consumedQuantity?: number;

  @IsEnum(Unit)
  unit: Unit;

  @IsOptional()
  @IsDateString()
  purchaseDate?: string;

  @IsOptional()
  @IsDateString()
  expiryDate?: string;

  @IsOptional()
  @IsString()
  storeName?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  unitPrice?: number;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateLotDto {
  @IsOptional()
  @IsNumber()
  @Min(0.001)
  purchasedQuantity?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  consumedQuantity?: number;

  @IsOptional()
  @IsDateString()
  expiryDate?: string;

  @IsOptional()
  @IsString()
  storeName?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  unitPrice?: number;
}

export class ConsumeItemDto {
  @IsNumber()
  @Min(0.001)
  quantity: number;
}
