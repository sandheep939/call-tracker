import { toNodeHandler, type MonorepoAuth } from '@call-tracker/auth/server';

import {
  MONOREPO_AUTH,
  MONOREPO_AUTH_HANDLER,
} from '@/infra/auth/auth.constants';

export const authHandlerProvider = {
  provide: MONOREPO_AUTH_HANDLER,
  inject: [MONOREPO_AUTH],
  useFactory: (auth: MonorepoAuth) => toNodeHandler(auth),
};
