import { Module } from '@nestjs/common';

import { AuthController } from '@/http/auth/auth.controller';
import { ActiveMemberGuard } from '@/http/auth/active-member.guard';
import { authHandlerProvider } from '@/infra/auth/auth-handler.provider';
import { authProvider } from '@/infra/auth/auth.provider';
import { MONOREPO_AUTH } from '@/infra/auth/auth.constants';

@Module({
  controllers: [AuthController],
  providers: [authProvider, authHandlerProvider, ActiveMemberGuard],
  exports: [MONOREPO_AUTH, ActiveMemberGuard],
})
export class AuthModule {}
