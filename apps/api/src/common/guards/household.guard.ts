import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class HouseholdGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    if (!user?.id) {
      throw new ForbiddenException('Authentication required');
    }

    const householdId =
      request.params?.householdId ||
      request.headers['x-household-id'] ||
      request.query?.householdId ||
      request.body?.householdId;

    if (!householdId || typeof householdId !== 'string') {
      throw new BadRequestException('householdId is required');
    }

    const membership = await this.prisma.householdMember.findUnique({
      where: {
        householdId_userId: {
          householdId,
          userId: user.id,
        },
      },
    });

    if (!membership) {
      throw new ForbiddenException('You do not have access to this household');
    }

    request.householdId = householdId;
    request.householdRole = membership.role;
    return true;
  }
}
