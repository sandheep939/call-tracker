import { Injectable } from '@nestjs/common';
import {
  healthResponseSchema,
  type HealthResponse,
} from '@call-tracker/entities';

@Injectable()
export class AppService {
  getHealth(): HealthResponse {
    return healthResponseSchema.parse({ status: 'ok' });
  }
}
