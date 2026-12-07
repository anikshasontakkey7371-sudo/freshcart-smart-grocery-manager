import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { HouseholdRole, InviteStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateHouseholdDto, InviteMemberDto } from './dto/households.dto';

@Injectable()
export class HouseholdsService {
  constructor(private readonly prisma: PrismaService) {}

  async listForUser(userId: string) {
    const memberships = await this.prisma.householdMember.findMany({
      where: { userId },
      include: {
        household: {
          include: {
            _count: { select: { members: true, items: true } },
          },
        },
      },
      orderBy: { joinedAt: 'asc' },
    });
    return memberships.map((m) => ({
      ...m.household,
      role: m.role,
    }));
  }

  async create(userId: string, dto: CreateHouseholdDto) {
    return this.prisma.household.create({
      data: {
        name: dto.name,
        currency: dto.currency || 'INR',
        timezone: dto.timezone || 'Asia/Kolkata',
        members: {
          create: {
            userId,
            role: HouseholdRole.OWNER,
          },
        },
      },
      include: {
        members: {
          include: {
            user: { select: { id: true, name: true, email: true } },
          },
        },
      },
    });
  }

  async getDetails(householdId: string) {
    const household = await this.prisma.household.findUnique({
      where: { id: householdId },
      include: {
        members: {
          include: {
            user: { select: { id: true, name: true, email: true } },
          },
          orderBy: { joinedAt: 'asc' },
        },
        invites: {
          where: { status: InviteStatus.PENDING },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    if (!household) throw new NotFoundException('Household not found');
    return household;
  }

  async inviteMember(householdId: string, invitedById: string, role: HouseholdRole, dto: InviteMemberDto) {
    if (role !== HouseholdRole.OWNER) {
      throw new ForbiddenException('Only household owners can invite members');
    }

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    return this.prisma.householdInvite.create({
      data: {
        householdId,
        email: dto.email.toLowerCase(),
        role: dto.role || HouseholdRole.MEMBER,
        invitedById,
        expiresAt,
      },
    });
  }

  async acceptInvite(token: string, userId: string, userEmail: string) {
    const invite = await this.prisma.householdInvite.findUnique({ where: { token } });
    if (!invite) throw new NotFoundException('Invite not found');
    if (invite.status !== InviteStatus.PENDING) {
      throw new BadRequestException('Invite is no longer pending');
    }
    if (invite.expiresAt < new Date()) {
      await this.prisma.householdInvite.update({
        where: { id: invite.id },
        data: { status: InviteStatus.EXPIRED },
      });
      throw new BadRequestException('Invite has expired');
    }
    if (invite.email.toLowerCase() !== userEmail.toLowerCase()) {
      throw new ForbiddenException('This invite was sent to a different email address');
    }

    const existing = await this.prisma.householdMember.findUnique({
      where: { householdId_userId: { householdId: invite.householdId, userId } },
    });
    if (!existing) {
      await this.prisma.householdMember.create({
        data: {
          householdId: invite.householdId,
          userId,
          role: invite.role,
        },
      });
    }

    await this.prisma.householdInvite.update({
      where: { id: invite.id },
      data: { status: InviteStatus.ACCEPTED },
    });

    return { householdId: invite.householdId, status: 'ACCEPTED' };
  }

  async updateMemberRole(
    householdId: string,
    actorRole: HouseholdRole,
    memberId: string,
    newRole: HouseholdRole,
  ) {
    if (actorRole !== HouseholdRole.OWNER) {
      throw new ForbiddenException('Only household owners can change roles');
    }
    return this.prisma.householdMember.update({
      where: { id: memberId, householdId },
      data: { role: newRole },
    });
  }

  async removeMember(householdId: string, actorRole: HouseholdRole, memberId: string) {
    if (actorRole !== HouseholdRole.OWNER) {
      throw new ForbiddenException('Only household owners can remove members');
    }
    await this.prisma.householdMember.delete({
      where: { id: memberId, householdId },
    });
    return { deleted: true };
  }
}
