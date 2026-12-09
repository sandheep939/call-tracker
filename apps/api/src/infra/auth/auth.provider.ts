import { createMonorepoAuth } from '@call-tracker/auth/server';
import { serverEnv } from '@call-tracker/env/server';

import { MONOREPO_AUTH } from '@/infra/auth/auth.constants';
import { DATABASE, type AppDatabase } from '@/infra/db/database.constants';

export const authProvider = {
  provide: MONOREPO_AUTH,
  inject: [DATABASE],
  useFactory: (database: AppDatabase) =>
    createMonorepoAuth({
      database,
      environment: {
        BETTER_AUTH_URL: serverEnv.BETTER_AUTH_URL,
        BETTER_AUTH_SECRET: serverEnv.BETTER_AUTH_SECRET,
        AUTH_TRUSTED_ORIGINS: serverEnv.AUTH_TRUSTED_ORIGINS,
      },
    }),
};
