import { ApiProperty } from '@nestjs/swagger';

import {
  CALL_RECORD_BATCH_MAX,
  callTypeSchema,
  type CallRecordUpload,
  type CallType,
  type UploadCallRecordsRequest,
  type UploadCallRecordsResponse,
} from '@call-tracker/entities';

/** OpenAPI adapters; validation is `uploadCallRecordsRequestSchema`. */
export class CallRecordUploadDto implements CallRecordUpload {
  @ApiProperty({ minLength: 1, maxLength: 64, example: '4821' })
  deviceCallId!: string;

  @ApiProperty({
    description: 'Stored encrypted. Empty for private calls.',
    maxLength: 32,
    example: '+15550100',
  })
  phoneNumber!: string;

  @ApiProperty({ nullable: true, maxLength: 200, example: null })
  contactName!: string | null;

  @ApiProperty({ enum: callTypeSchema.options, example: 'outgoing' })
  type!: CallType;

  @ApiProperty({ format: 'date-time', example: '2026-12-07T09:30:00.000Z' })
  startedAt!: string;

  @ApiProperty({ minimum: 0, maximum: 86400, example: 65 })
  durationSec!: number;

  @ApiProperty({ nullable: true, example: 1 })
  simSubscriptionId!: number | null;
}

export class UploadCallRecordsRequestDto implements UploadCallRecordsRequest {
  @ApiProperty({
    format: 'uuid',
    example: '0b6f8e2a-3c4d-4e5f-8a9b-1c2d3e4f5a6b',
  })
  deviceId!: string;

  @ApiProperty({
    type: [CallRecordUploadDto],
    minItems: 1,
    maxItems: CALL_RECORD_BATCH_MAX,
  })
  records!: CallRecordUploadDto[];
}

export class UploadCallRecordsResponseDto implements UploadCallRecordsResponse {
  @ApiProperty({
    description: 'Records stored for the first time.',
    example: 2,
  })
  accepted!: number;

  @ApiProperty({
    description: 'Records already stored earlier, or repeated in this batch.',
    example: 0,
  })
  duplicates!: number;
}
