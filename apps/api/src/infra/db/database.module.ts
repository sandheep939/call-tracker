import { Global, Module } from '@nestjs/common';

import { createPostgresDb } from '@call-tracker/db';

import { DATABASE } from '@/infra/db/database.constants';

@Global()
@Module({
  providers: [{ provide: DATABASE, useFactory: () => createPostgresDb() }],
  exports: [DATABASE],
})
export class DatabaseModule {}
