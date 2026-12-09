import {
  createParamDecorator,
  InternalServerErrorException,
  type ExecutionContext,
} from '@nestjs/common';

import type { RequestWithActor } from '@/http/auth/active-member.guard';

/** The caller set by `ActiveMemberGuard`; fails closed if the guard is missing. */
export const CurrentActor = createParamDecorator(
  (_data: unknown, context: ExecutionContext) => {
    const { actor } = context.switchToHttp().getRequest<RequestWithActor>();
    if (!actor) {
      throw new InternalServerErrorException();
    }
    return actor;
  },
);
