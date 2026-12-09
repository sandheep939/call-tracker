import { ApiProperty } from '@nestjs/swagger';

import type {
  RegisterDeviceRequest,
  RegisterDeviceResponse,
} from '@call-tracker/entities';

/** OpenAPI adapter; validation is `registerDeviceRequestSchema`. */
export class RegisterDeviceRequestDto implements RegisterDeviceRequest {
  @ApiProperty({
    description: 'A random id the app creates once per installation.',
    format: 'uuid',
    example: '3f1c2b9e-8f6a-4c1d-9a2b-7e5f4d3c2b1a',
  })
  installationId!: string;

  @ApiProperty({ enum: ['android'], example: 'android' })
  platform!: 'android';

  @ApiProperty({
    description: 'The phone model, for display only.',
    nullable: true,
    maxLength: 100,
    example: 'Pixel 8',
  })
  model!: string | null;
}

export class RegisterDeviceResponseDto implements RegisterDeviceResponse {
  @ApiProperty({
    description: 'The device id to use when uploading call records.',
    format: 'uuid',
    example: '0b6f8e2a-3c4d-4e5f-8a9b-1c2d3e4f5a6b',
  })
  deviceId!: string;
}
