import { IsDateString, IsEnum, IsNumber, IsOptional, IsString, Min, MinLength } from 'class-validator';
import { Unit } from '@prisma/client';

export class CreatePriceDto {
  @IsString()
  itemId: string;

  @IsString()
  @MinLength(1)
  storeName: string;

  @IsNumber()
  @Min(0)
  price: number;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsNumber()
  @Min(0.001)
  quantity?: number;

  @IsOptional()
  @IsEnum(Unit)
  unit?: Unit;

  @IsOptional()
  @IsDateString()
  recordedAt?: string;
}
