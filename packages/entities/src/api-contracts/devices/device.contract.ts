import { z } from "zod";

export const devicePlatformSchema = z.enum(["android"]);

export const registerDeviceRequestSchema = z.object({
  installationId: z.uuid().meta({
    description: "A random id the app creates once per installation.",
    example: "3f1c2b9e-8f6a-4c1d-9a2b-7e5f4d3c2b1a"
  }),
  platform: devicePlatformSchema,
  model: z.string().max(100).nullable().meta({
    description: "The phone model, for display only.",
    example: "Pixel 8"
  })
});

export type RegisterDeviceRequest = z.infer<typeof registerDeviceRequestSchema>;

export const registerDeviceResponseSchema = z.object({
  deviceId: z.uuid().meta({
    description: "The device id to use when uploading call records.",
    example: "0b6f8e2a-3c4d-4e5f-8a9b-1c2d3e4f5a6b"
  })
});

export type RegisterDeviceResponse = z.infer<
  typeof registerDeviceResponseSchema
>;
