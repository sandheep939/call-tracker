import { Injectable } from '@nestjs/common';

import type {
  RegisterDeviceRequest,
  RegisterDeviceResponse,
} from '@call-tracker/entities';

import type { Actor } from '@/domain/call-sync/actor';
import { DeviceRepository } from '@/infra/db/repositories/device.repository';

@Injectable()
export class RegisterDeviceUseCase {
  constructor(private readonly devices: DeviceRepository) {}

  async execute(
    actor: Actor,
    request: RegisterDeviceRequest,
  ): Promise<RegisterDeviceResponse> {
    return { deviceId: await this.devices.upsertForActor(actor, request) };
  }
}
