import {
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import type { Request } from 'express';

import { fromNodeHeaders, type MonorepoAuth } from '@call-tracker/auth/server';

import type { Actor } from '@/domain/call-sync/actor';
import { MONOREPO_AUTH } from '@/infra/auth/auth.constants';

export type RequestWithActor = Request & { actor?: Actor };

/** Better Auth API errors carry an HTTP status; anything else is unexpected. */
function isAuthApiError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'statusCode' in error;
}

/**
 * Requires a valid session with an active company the caller still belongs
 * to. Membership is re-read on every request so removed members lose access
 * immediately.
 */
@Injectable()
export class ActiveMemberGuard implements CanActivate {
  constructor(@Inject(MONOREPO_AUTH) private readonly auth: MonorepoAuth) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithActor>();
    const headers = fromNodeHeaders(request.headers);

    const session = await this.auth.api.getSession({ headers });
    if (!session) {
      throw new UnauthorizedException('Sign in to continue.');
    }

    const organizationId = session.session.activeOrganizationId;
    if (!organizationId) {
      throw new ForbiddenException('Select a company first.');
    }

    const member = await this.findActiveMember(headers);
    if (!member || member.organizationId !== organizationId) {
      throw new ForbiddenException('You are not a member of this company.');
    }

    request.actor = {
      userId: session.user.id,
      organizationId,
      role: member.role,
    };
    return true;
  }

  private async findActiveMember(headers: Headers) {
    try {
      return await this.auth.api.getActiveMember({ headers });
    } catch (error) {
      if (isAuthApiError(error)) return null;
      throw error;
    }
  }
}
