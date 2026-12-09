import { Inject, Injectable } from '@nestjs/common';

import {
  deviceBelongsTo,
  markDeviceSynced,
  upsertDevice,
} from '@call-tracker/db/call-tracking';
import type { RegisterDeviceRequest } from '@call-tracker/entities';

import type { Actor } from '@/domain/call-sync/actor';
import { DATABASE, type AppDatabase } from '@/infra/db/database.constants';

/** Device persistence. Every query is scoped to the caller's company and user. */
@Injectable()
export class DeviceRepository {
  constructor(@Inject(DATABASE) private readonly db: AppDatabase) {}

  upsertForActor(actor: Actor, input: RegisterDeviceRequest): Promise<string> {
    return upsertDevice(this.db, {
      organizationId: actor.organizationId,
      userId: actor.userId,
      installationId: input.installationId,
      platform: input.platform,
      model: input.model,
    });
  }

  existsForActor(actor: Actor, deviceId: string): Promise<boolean> {
    return deviceBelongsTo(this.db, actor, deviceId);
  }

  markSynced(actor: Actor, deviceId: string, at: Date): Promise<void> {
    return markDeviceSynced(this.db, actor, deviceId, at);
  }
}
