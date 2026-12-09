/** The device does not exist for this caller in this company. */
export class DeviceNotFoundError extends Error {
  constructor() {
    super('Device not found.');
    this.name = 'DeviceNotFoundError';
  }
}
