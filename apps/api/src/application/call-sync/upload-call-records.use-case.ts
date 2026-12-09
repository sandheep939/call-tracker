import { Inject, Injectable } from '@nestjs/common';

import type {
  CallRecordUpload,
  UploadCallRecordsRequest,
  UploadCallRecordsResponse,
} from '@call-tracker/entities';

import type { Actor } from '@/domain/call-sync/actor';
import { DeviceNotFoundError } from '@/domain/call-sync/call-sync.errors';
import type { CallDataCipher } from '@/infra/crypto/call-data-cipher';
import { CALL_DATA_CIPHER } from '@/infra/crypto/call-data-cipher.constants';
import {
  CallRecordRepository,
  type NewCallRecordRow,
} from '@/infra/db/repositories/call-record.repository';
import { DeviceRepository } from '@/infra/db/repositories/device.repository';

@Injectable()
export class UploadCallRecordsUseCase {
  constructor(
    private readonly devices: DeviceRepository,
    private readonly callRecords: CallRecordRepository,
    @Inject(CALL_DATA_CIPHER) private readonly cipher: CallDataCipher,
  ) {}

  async execute(
    actor: Actor,
    request: UploadCallRecordsRequest,
  ): Promise<UploadCallRecordsResponse> {
    const ownsDevice = await this.devices.existsForActor(
      actor,
      request.deviceId,
    );
    if (!ownsDevice) {
      throw new DeviceNotFoundError();
    }

    const rows = request.records.map((record) =>
      this.toRow(actor, request.deviceId, record),
    );
    const accepted = await this.callRecords.insertNew(rows);
    await this.devices.markSynced(actor, request.deviceId, new Date());

    return { accepted, duplicates: rows.length - accepted };
  }

  private toRow(
    actor: Actor,
    deviceId: string,
    record: CallRecordUpload,
  ): NewCallRecordRow {
    return {
      organizationId: actor.organizationId,
      userId: actor.userId,
      deviceId,
      deviceCallId: record.deviceCallId,
      phoneNumberCiphertext: this.cipher.encrypt(record.phoneNumber),
      phoneNumberHash: this.cipher.hashPhoneNumber(record.phoneNumber),
      contactNameCiphertext:
        record.contactName === null
          ? null
          : this.cipher.encrypt(record.contactName),
      callType: record.type,
      startedAt: new Date(record.startedAt),
      durationSec: record.durationSec,
      simSubscriptionId: record.simSubscriptionId,
    };
  }
}
