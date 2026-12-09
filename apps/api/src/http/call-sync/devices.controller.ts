import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import {
  registerDeviceRequestSchema,
  type RegisterDeviceRequest,
} from '@call-tracker/entities';

import { RegisterDeviceUseCase } from '@/application/call-sync/register-device.use-case';
import type { Actor } from '@/domain/call-sync/actor';
import { ActiveMemberGuard } from '@/http/auth/active-member.guard';
import { CurrentActor } from '@/http/auth/current-actor.decorator';
import {
  RegisterDeviceRequestDto,
  RegisterDeviceResponseDto,
} from '@/http/call-sync/dto/register-device.dto';
import { ZodValidationPipe } from '@/http/validation/zod-validation.pipe';

@ApiTags('Call sync')
@Controller('api/v1/devices')
@UseGuards(ActiveMemberGuard)
export class DevicesController {
  constructor(private readonly registerDevice: RegisterDeviceUseCase) {}

  @Post()
  @ApiOperation({
    summary: 'Register this phone for the signed-in employee',
    description:
      'Registers the phone in the caller’s active company. Repeating the call with the same installation id returns the same device id.',
  })
  @ApiBody({ type: RegisterDeviceRequestDto })
  @ApiCreatedResponse({
    description: 'The phone is registered.',
    type: RegisterDeviceResponseDto,
    examples: {
      registered: {
        summary: 'Registered device',
        value: { deviceId: '0b6f8e2a-3c4d-4e5f-8a9b-1c2d3e4f5a6b' },
      },
    },
  })
  @ApiBadRequestResponse({ description: 'The request body is invalid.' })
  @ApiUnauthorizedResponse({ description: 'No valid session.' })
  @ApiForbiddenResponse({
    description: 'No active company, or the caller is not a member of it.',
  })
  register(
    @CurrentActor() actor: Actor,
    @Body(new ZodValidationPipe(registerDeviceRequestSchema))
    body: RegisterDeviceRequest,
  ): Promise<RegisterDeviceResponseDto> {
    return this.registerDevice.execute(actor, body);
  }
}
