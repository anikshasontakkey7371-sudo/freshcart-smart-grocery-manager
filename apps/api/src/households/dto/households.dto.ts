import { IsEmail, IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import { HouseholdRole } from '@prisma/client';

export class CreateHouseholdDto {
  @IsString()
  @MinLength(2)
  name: string;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsString()
  timezone?: string;
}

export class InviteMemberDto {
  @IsEmail()
  email: string;

  @IsOptional()
  @IsEnum(HouseholdRole)
  role?: HouseholdRole;
}

export class UpdateMemberRoleDto {
  @IsEnum(HouseholdRole)
  role: HouseholdRole;
}
