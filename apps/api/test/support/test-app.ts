import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { App } from 'supertest/types';

import type { MonorepoAuth } from '@call-tracker/auth/server';
import {
  createMigratedTestDatabase,
  type TestDatabase,
} from '@call-tracker/db/testing';

import { AppModule } from '@/app.module';
import { MONOREPO_AUTH } from '@/infra/auth/auth.constants';
import { DATABASE } from '@/infra/db/database.constants';

export type TestApp = {
  app: INestApplication<App>;
  auth: MonorepoAuth;
  database: TestDatabase;
  close: () => Promise<void>;
};

/**
 * Builds the real AppModule against an in-memory PostgreSQL (PGlite) that has
 * the production migration applied. Each call gets an empty database.
 */
export async function createTestApp(): Promise<TestApp> {
  const database = await createMigratedTestDatabase();

  const moduleFixture = await Test.createTestingModule({
    imports: [AppModule],
  })
    .overrideProvider(DATABASE)
    .useValue(database.db)
    .compile();

  const app = moduleFixture.createNestApplication<INestApplication<App>>();
  await app.init();

  return {
    app,
    auth: app.get<MonorepoAuth>(MONOREPO_AUTH),
    database,
    close: async () => {
      await app.close();
      await database.close();
    },
  };
}
