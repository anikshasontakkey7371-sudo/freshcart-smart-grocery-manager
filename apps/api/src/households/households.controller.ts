import { Body, Controller, Delete, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { HouseholdGuard } from '../common/guards/household.guard';
import { CurrentUser, AuthUser } from '../common/decorators/current-user.decorator';
import { HouseholdsService } from './households.service';
import { CreateHouseholdDto, InviteMemberDto, UpdateMemberRoleDto } from './dto/households.dto';

@Controller('households')
@UseGuards(JwtAuthGuard)
export class HouseholdsController {
  constructor(private readonly householdsService: HouseholdsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.householdsService.listForUser(user.id);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateHouseholdDto) {
    return this.householdsService.create(user.id, dto);
  }

  @Post('invites/:token/accept')
  acceptInvite(@Param('token') token: string, @CurrentUser() user: AuthUser) {
    return this.householdsService.acceptInvite(token, user.id, user.email);
  }

  @Get(':householdId')
  @UseGuards(HouseholdGuard)
  getDetails(@Param('householdId') householdId: string) {
    return this.householdsService.getDetails(householdId);
  }

  @Post(':householdId/invites')
  @UseGuards(HouseholdGuard)
  inviteMember(
    @Param('householdId') householdId: string,
    @CurrentUser() user: AuthUser,
    @Req() req: any,
    @Body() dto: InviteMemberDto,
  ) {
    return this.householdsService.inviteMember(householdId, user.id, req.householdRole, dto);
  }

  @Patch(':householdId/members/:memberId')
  @UseGuards(HouseholdGuard)
  updateMemberRole(
    @Param('householdId') householdId: string,
    @Param('memberId') memberId: string,
    @Req() req: any,
    @Body() dto: UpdateMemberRoleDto,
  ) {
    return this.householdsService.updateMemberRole(householdId, req.householdRole, memberId, dto.role);
  }

  @Delete(':householdId/members/:memberId')
  @UseGuards(HouseholdGuard)
  removeMember(
    @Param('householdId') householdId: string,
    @Param('memberId') memberId: string,
    @Req() req: any,
  ) {
    return this.householdsService.removeMember(householdId, req.householdRole, memberId);
  }
}
