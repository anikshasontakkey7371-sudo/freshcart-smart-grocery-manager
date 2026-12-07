import { Type } from 'class-transformer';
import { IsArray, IsDateString, IsEnum, IsNumber, IsOptional, IsString, Min, ValidateNested } from 'class-validator';
import { Unit } from '@prisma/client';

export class ConfirmedReceiptItemDto {
  @IsString()
  name: string;

  @IsNumber()
  @Min(0.001)
  quantity: number;

  @IsEnum(Unit)
  unit: Unit;

  @IsNumber()
  @Min(0)
  price: number;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  aisle?: string;

  @IsOptional()
  @IsDateString()
  expiryDate?: string;
}

export class ConfirmReceiptDto {
  @IsString()
  storeName: string;

  @IsOptional()
  @IsDateString()
  purchaseDate?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ConfirmedReceiptItemDto)
  items: ConfirmedReceiptItemDto[];
}
