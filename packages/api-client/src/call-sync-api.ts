import type { ServiceOptions } from "@/client/axios-instance";
import { getClient } from "@/client/axios-instance";
import { apiBasePath } from "@/api-paths";
import {
  registerDeviceResponseSchema,
  uploadCallRecordsResponseSchema,
  type RegisterDeviceRequest,
  type RegisterDeviceResponse,
  type UploadCallRecordsRequest,
  type UploadCallRecordsResponse
} from "@call-tracker/entities";

/**
 * Call-sync endpoints. Callers pass the Better Auth session cookie in
 * `options.headers.Cookie`; responses are parsed with the shared contracts.
 */
export const callSyncApi = {
  async registerDevice(
    body: RegisterDeviceRequest,
    options?: ServiceOptions
  ): Promise<RegisterDeviceResponse> {
    const response = await getClient(options).post<unknown>(
      `${apiBasePath}/devices`,
      body
    );
    return registerDeviceResponseSchema.parse(response.data);
  },

  async uploadCallRecords(
    body: UploadCallRecordsRequest,
    options?: ServiceOptions
  ): Promise<UploadCallRecordsResponse> {
    const response = await getClient(options).post<unknown>(
      `${apiBasePath}/call-records/batch`,
      body
    );
    return uploadCallRecordsResponseSchema.parse(response.data);
  }
};
