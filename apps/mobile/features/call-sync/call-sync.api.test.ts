import { describe, expect, it } from "vitest";

import { callSyncApi, type ServiceOptions } from "@call-tracker/api-client";

type AxiosAdapter = NonNullable<ServiceOptions["adapter"]>;
type InternalAxiosRequestConfig = Parameters<AxiosAdapter>[0];

const record = {
  deviceCallId: "c1",
  phoneNumber: "+15550100",
  contactName: null,
  type: "outgoing" as const,
  startedAt: "2026-12-07T09:30:00.000Z",
  durationSec: 10,
  simSubscriptionId: 1
};

function stubAdapter(data: unknown) {
  const requests: InternalAxiosRequestConfig[] = [];
  const adapter: AxiosAdapter = async (config) => {
    requests.push(config);
    return { data, status: 201, statusText: "Created", headers: {}, config };
  };
  return { adapter, requests };
}

describe("callSyncApi.uploadCallRecords", () => {
  it("TEST-SYNCMOB-009 posts the batch with the session cookie", async () => {
    const { adapter, requests } = stubAdapter({ accepted: 2, duplicates: 0 });

    const result = await callSyncApi.uploadCallRecords(
      { deviceId: "0b6f8e2a-3c4d-4e5f-8a9b-1c2d3e4f5a6b", records: [record] },
      {
        baseURL: "https://api.example.test",
        headers: { Cookie: "better-auth.session_token=abc" },
        adapter
      }
    );

    expect(result).toEqual({ accepted: 2, duplicates: 0 });
    expect(requests[0].url).toBe("/api/v1/call-records/batch");
    expect(requests[0].method).toBe("post");
    expect(requests[0].headers.Cookie).toBe("better-auth.session_token=abc");
    expect(JSON.parse(requests[0].data as string).records).toHaveLength(1);
  });

  it("TEST-SYNCMOB-010 rejects a malformed response", async () => {
    const { adapter } = stubAdapter({ accepted: "two" });

    await expect(
      callSyncApi.uploadCallRecords(
        { deviceId: "0b6f8e2a-3c4d-4e5f-8a9b-1c2d3e4f5a6b", records: [record] },
        { baseURL: "https://api.example.test", adapter }
      )
    ).rejects.toThrow();
  });
});
