import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { validateServerEnv } from '@call-tracker/env/server';

import { AppController } from '@/app.controller';
import { AppService } from '@/app.service';
import { AuthModule } from '@/http/auth/auth.module';
import { CallSyncModule } from '@/http/call-sync/call-sync.module';
import { DatabaseModule } from '@/infra/db/database.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath: '../../.env',
      isGlobal: true,
      validate: (config: Record<string, unknown>) => validateServerEnv(config),
    }),
    DatabaseModule,
    AuthModule,
    CallSyncModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
