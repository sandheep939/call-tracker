import request from 'supertest';
import type { App } from 'supertest/types';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { CallRecordUpload } from '@call-tracker/entities';

import { CALL_DATA_CIPHER } from '@/infra/crypto/call-data-cipher.constants';
import type { CallDataCipher } from '@/infra/crypto/call-data-cipher';
import { createTestApp, type TestApp } from '@test/support/test-app';
import {
  createCompany,
  setActiveCompany,
  signUp,
  type SignedInUser,
} from '@test/support/test-users';

const INSTALLATION_ID = '3f1c2b9e-8f6a-4c1d-9a2b-7e5f4d3c2b1a';

function record(
  deviceCallId: string,
  overrides: Partial<CallRecordUpload> = {},
): CallRecordUpload {
  return {
    deviceCallId,
    phoneNumber: '+15550100',
    contactName: null,
    type: 'outgoing',
    startedAt: '2026-12-07T09:30:00.000Z',
    durationSec: 65,
    simSubscriptionId: 1,
    ...overrides,
  };
}

describe('Call sync API (e2e)', () => {
  let testApp: TestApp;
  let server: App;
  let alice: SignedInUser;
  let companyA: string;

  const registerDevice = (user: SignedInUser, body: object) =>
    request(server)
      .post('/api/v1/devices')
      .set('Cookie', user.cookie)
      .send(body);

  const upload = (
    user: SignedInUser | null,
    deviceId: string,
    records: unknown[],
  ) => {
    const call = request(server).post('/api/v1/call-records/batch');
    if (user) call.set('Cookie', user.cookie);
    return call.send({ deviceId, records });
  };

  const registerAliceDevice = async () => {
    const response = await registerDevice(alice, {
      installationId: INSTALLATION_ID,
      platform: 'android',
      model: 'Pixel 8',
    }).expect(201);
    return (response.body as { deviceId: string }).deviceId;
  };

  const countRecords = async () =>
    (await testApp.database.listCallRecords()).length;

  beforeEach(async () => {
    testApp = await createTestApp();
    server = testApp.app.getHttpServer();
    alice = await signUp(server, 'alice@example.test');
    companyA = await createCompany(server, alice, 'company-a');
    await setActiveCompany(server, alice, companyA);
  });

  afterEach(async () => {
    await testApp.close();
  });

  describe('POST /api/v1/devices', () => {
    it('TEST-SYNCAPI-001 registers a device for the caller in the active company', async () => {
      const deviceId = await registerAliceDevice();

      const rows = await testApp.database.listDevices();
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({
        id: deviceId,
        organizationId: companyA,
        userId: alice.userId,
        platform: 'android',
        model: 'Pixel 8',
      });
    });

    it('TEST-SYNCAPI-002 returns the same device id when registered again', async () => {
      const first = await registerAliceDevice();
      const second = await registerAliceDevice();

      expect(second).toBe(first);
      expect(await testApp.database.listDevices()).toHaveLength(1);
    });

    it('TEST-SYNCAPI-003 rejects a request without a session', async () => {
      await request(server)
        .post('/api/v1/devices')
        .send({ installationId: INSTALLATION_ID, platform: 'android' })
        .expect(401);

      expect(await testApp.database.listDevices()).toHaveLength(0);
    });

    it('TEST-SYNCAPI-004 rejects a signed-in user with no company', async () => {
      const dave = await signUp(server, 'dave@example.test');

      await registerDevice(dave, {
        installationId: INSTALLATION_ID,
        platform: 'android',
        model: null,
      }).expect(403);

      expect(await testApp.database.listDevices()).toHaveLength(0);
    });

    it('TEST-SYNCAPI-005 rejects an invalid installation id', async () => {
      const response = await registerDevice(alice, {
        installationId: 'not-a-uuid',
        platform: 'android',
        model: null,
      }).expect(400);

      expect(JSON.stringify(response.body)).toContain('installationId');
      expect(await testApp.database.listDevices()).toHaveLength(0);
    });
  });

  describe('POST /api/v1/call-records/batch', () => {
    let deviceId: string;

    beforeEach(async () => {
      deviceId = await registerAliceDevice();
    });

    it('TEST-SYNCAPI-006 stores new records encrypted and scoped to the company', async () => {
      const response = await upload(alice, deviceId, [
        record('c1', {
          phoneNumber: '+91 98765 43210',
          contactName: 'Ravi',
        }),
        record('c2', { type: 'missed', durationSec: 0 }),
      ]).expect(201);

      expect(response.body).toEqual({ accepted: 2, duplicates: 0 });
      const rows = await testApp.database.listCallRecords();
      expect(rows).toHaveLength(2);

      const cipher = testApp.app.get<CallDataCipher>(CALL_DATA_CIPHER);
      const c1 = rows.find((row) => row.deviceCallId === 'c1');
      expect(c1).toMatchObject({
        organizationId: companyA,
        userId: alice.userId,
        deviceId,
        callType: 'outgoing',
        durationSec: 65,
      });
      expect(c1?.phoneNumberCiphertext).not.toContain('98765');
      expect(cipher.decrypt(c1!.phoneNumberCiphertext)).toBe('+91 98765 43210');
      expect(cipher.decrypt(c1!.contactNameCiphertext!)).toBe('Ravi');
      expect(c1?.phoneNumberHash).toBe(cipher.hashPhoneNumber('+919876543210'));

      const [deviceRow] = await testApp.database.listDevices();
      expect(deviceRow.id).toBe(deviceId);
      expect(deviceRow.lastSyncAt).toBeInstanceOf(Date);
    });

    it('TEST-SYNCAPI-007 counts a repeated batch as duplicates', async () => {
      const batch = [record('c1'), record('c2')];
      await upload(alice, deviceId, batch).expect(201);

      const response = await upload(alice, deviceId, batch).expect(201);

      expect(response.body).toEqual({ accepted: 0, duplicates: 2 });
      expect(await countRecords()).toBe(2);
    });

    it('TEST-SYNCAPI-008 stores only the new record from an overlapping batch', async () => {
      await upload(alice, deviceId, [record('c1'), record('c2')]).expect(201);

      const response = await upload(alice, deviceId, [
        record('c2'),
        record('c3'),
      ]).expect(201);

      expect(response.body).toEqual({ accepted: 1, duplicates: 1 });
      expect(await countRecords()).toBe(3);
    });

    it('TEST-SYNCAPI-009 stores a record repeated inside one batch once', async () => {
      const response = await upload(alice, deviceId, [
        record('c9'),
        record('c9'),
      ]).expect(201);

      expect(response.body).toEqual({ accepted: 1, duplicates: 1 });
      expect(await countRecords()).toBe(1);
    });

    it('TEST-SYNCAPI-010 rejects an upload without a session', async () => {
      await upload(null, deviceId, [record('c1')]).expect(401);

      expect(await countRecords()).toBe(0);
    });

    it('TEST-SYNCAPI-011 rejects a caller removed from the company', async () => {
      const bob = await signUp(server, 'bob@example.test');
      await testApp.auth.api.addMember({
        body: { userId: bob.userId, organizationId: companyA, role: 'member' },
      });
      await setActiveCompany(server, bob, companyA);
      const bobDevice = await registerDevice(bob, {
        installationId: '9a1c2b9e-8f6a-4c1d-9a2b-7e5f4d3c2b1a',
        platform: 'android',
        model: null,
      }).expect(201);
      await testApp.auth.api.removeMember({
        headers: new Headers({ cookie: alice.cookie }),
        body: { memberIdOrEmail: 'bob@example.test', organizationId: companyA },
      });

      await upload(bob, (bobDevice.body as { deviceId: string }).deviceId, [
        record('c1'),
      ]).expect(403);

      expect(await countRecords()).toBe(0);
    });

    it("TEST-SYNCAPI-012 hides another member's device in the same company", async () => {
      const bob = await signUp(server, 'bob@example.test');
      await testApp.auth.api.addMember({
        body: { userId: bob.userId, organizationId: companyA, role: 'member' },
      });
      await setActiveCompany(server, bob, companyA);

      await upload(bob, deviceId, [record('c1')]).expect(404);

      expect(await countRecords()).toBe(0);
    });

    it("TEST-SYNCAPI-013 hides another company's device", async () => {
      const carol = await signUp(server, 'carol@example.test');
      const companyB = await createCompany(server, carol, 'company-b');
      await setActiveCompany(server, carol, companyB);

      await upload(carol, deviceId, [record('c1')]).expect(404);

      expect(await countRecords()).toBe(0);
    });

    it('TEST-SYNCAPI-014 rejects an empty batch', async () => {
      const response = await upload(alice, deviceId, []).expect(400);

      expect(JSON.stringify(response.body)).toContain('records');
      expect(await countRecords()).toBe(0);
    });

    it('TEST-SYNCAPI-015 accepts 200 records and rejects 201', async () => {
      const records = Array.from({ length: 201 }, (_, index) =>
        record(`r${index}`),
      );

      const accepted = await upload(
        alice,
        deviceId,
        records.slice(0, 200),
      ).expect(201);
      expect(accepted.body).toEqual({ accepted: 200, duplicates: 0 });

      await upload(
        alice,
        deviceId,
        records.map((item) => ({
          ...item,
          deviceCallId: `x${item.deviceCallId}`,
        })),
      ).expect(400);
      expect(await countRecords()).toBe(200);
    });

    it('TEST-SYNCAPI-016 rejects a negative duration', async () => {
      await upload(alice, deviceId, [record('c1', { durationSec: -1 })]).expect(
        400,
      );

      expect(await countRecords()).toBe(0);
    });

    it('TEST-SYNCAPI-017 rejects a start time that is not ISO 8601', async () => {
      await upload(alice, deviceId, [
        record('c1', { startedAt: 'yesterday' }),
      ]).expect(400);

      expect(await countRecords()).toBe(0);
    });

    it('TEST-SYNCAPI-018 rejects an unknown call type', async () => {
      await upload(alice, deviceId, [
        { ...record('c1'), type: 'conference' },
      ]).expect(400);

      expect(await countRecords()).toBe(0);
    });
  });
});
