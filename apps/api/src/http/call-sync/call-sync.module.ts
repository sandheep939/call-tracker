import { Module } from '@nestjs/common';

import { RegisterDeviceUseCase } from '@/application/call-sync/register-device.use-case';
import { UploadCallRecordsUseCase } from '@/application/call-sync/upload-call-records.use-case';
import { AuthModule } from '@/http/auth/auth.module';
import { CallRecordsController } from '@/http/call-sync/call-records.controller';
import { DevicesController } from '@/http/call-sync/devices.controller';
import { callDataCipherProvider } from '@/infra/crypto/call-data-cipher.provider';
import { CallRecordRepository } from '@/infra/db/repositories/call-record.repository';
import { DeviceRepository } from '@/infra/db/repositories/device.repository';

@Module({
  imports: [AuthModule],
  controllers: [DevicesController, CallRecordsController],
  providers: [
    RegisterDeviceUseCase,
    UploadCallRecordsUseCase,
    DeviceRepository,
    CallRecordRepository,
    callDataCipherProvider,
  ],
})
export class CallSyncModule {}
