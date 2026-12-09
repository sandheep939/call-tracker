/** SecureStore keys may only contain letters, digits, ".", "-" and "_". */
function safe(part: string): string {
  return part.replace(/[^A-Za-z0-9._-]/g, "_");
}

const PREFIX = "calltracker.sync";

export const callSyncKeys = {
  installationId: `${PREFIX}.installation-id`,
  deviceId: (organizationId: string) =>
    `${PREFIX}.${safe(organizationId)}.device-id`,
  cursor: (organizationId: string, deviceId: string) =>
    `${PREFIX}.${safe(organizationId)}.${safe(deviceId)}.cursor`,
  trackedSim: (organizationId: string) =>
    `${PREFIX}.${safe(organizationId)}.tracked-sim`,
  lastResult: (organizationId: string) =>
    `${PREFIX}.${safe(organizationId)}.last-result`
};
