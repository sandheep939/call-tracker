import {
  Body,
  Controller,
  NotFoundException,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import {
  uploadCallRecordsRequestSchema,
  type UploadCallRecordsRequest,
} from '@call-tracker/entities';

import { UploadCallRecordsUseCase } from '@/application/call-sync/upload-call-records.use-case';
import type { Actor } from '@/domain/call-sync/actor';
import { DeviceNotFoundError } from '@/domain/call-sync/call-sync.errors';
import { ActiveMemberGuard } from '@/http/auth/active-member.guard';
import { CurrentActor } from '@/http/auth/current-actor.decorator';
import {
  UploadCallRecordsRequestDto,
  UploadCallRecordsResponseDto,
} from '@/http/call-sync/dto/upload-call-records.dto';
import { ZodValidationPipe } from '@/http/validation/zod-validation.pipe';

@ApiTags('Call sync')
@Controller('api/v1/call-records')
@UseGuards(ActiveMemberGuard)
export class CallRecordsController {
  constructor(private readonly uploadCallRecords: UploadCallRecordsUseCase) {}

  @Post('batch')
  @ApiOperation({
    summary: 'Upload a batch of call records from a registered phone',
    description:
      'Stores up to 200 calls for the caller’s device in the active company. Calls already stored for that device are counted as duplicates, so retries are safe.',
  })
  @ApiBody({ type: UploadCallRecordsRequestDto })
  @ApiCreatedResponse({
    description: 'The batch was processed.',
    type: UploadCallRecordsResponseDto,
    examples: {
      firstUpload: {
        summary: 'All calls were new',
        value: { accepted: 2, duplicates: 0 },
      },
      retry: {
        summary: 'The same batch sent again',
        value: { accepted: 0, duplicates: 2 },
      },
    },
  })
  @ApiBadRequestResponse({ description: 'The request body is invalid.' })
  @ApiUnauthorizedResponse({ description: 'No valid session.' })
  @ApiForbiddenResponse({
    description: 'No active company, or the caller is not a member of it.',
  })
  @ApiNotFoundResponse({
    description: 'The device is not registered to the caller in this company.',
  })
  async upload(
    @CurrentActor() actor: Actor,
    @Body(new ZodValidationPipe(uploadCallRecordsRequestSchema))
    body: UploadCallRecordsRequest,
  ): Promise<UploadCallRecordsResponseDto> {
    try {
      return await this.uploadCallRecords.execute(actor, body);
    } catch (error) {
      if (error instanceof DeviceNotFoundError) {
        throw new NotFoundException(error.message);
      }
      throw error;
    }
  }
}
