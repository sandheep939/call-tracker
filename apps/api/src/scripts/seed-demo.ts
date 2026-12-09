import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { createMonorepoAuth } from '@call-tracker/auth/server';
import { createPostgresDb } from '@call-tracker/db';
import { serverEnv } from '@call-tracker/env/server';

/**
 * Creates a demo company with an owner and one employee so the mobile app can
 * be tried before the dashboard exists. Development only: refuses to run in
 * production. Passwords are supplied by the person running it, never generated
 * or stored. Not idempotent: rerunning with the same e-mails fails clearly.
 *
 *   pnpm --filter api seed:demo -- --owner-email owner@example.test \
 *     --owner-password '...' --employee-email employee@example.test \
 *     --employee-password '...' [--company "Demo Company"]
 */
const OUTPUT_PATH = resolve(
  process.cwd(),
  '../../data/generated/demo-seed.json',
);

function readOptions() {
  const { values } = parseArgs({
    options: {
      'owner-email': { type: 'string' },
      'owner-password': { type: 'string' },
      'employee-email': { type: 'string' },
      'employee-password': { type: 'string' },
      company: { type: 'string', default: 'Demo Company' },
    },
  });
  const required = [
    'owner-email',
    'owner-password',
    'employee-email',
    'employee-password',
  ] as const;
  const missing = required.filter((name) => !values[name]);
  if (missing.length > 0) {
    throw new Error(
      `Missing options: ${missing.map((m) => `--${m}`).join(', ')}`,
    );
  }
  return {
    ownerEmail: values['owner-email']!,
    ownerPassword: values['owner-password']!,
    employeeEmail: values['employee-email']!,
    employeePassword: values['employee-password']!,
    company: values.company,
  };
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

async function seed() {
  if (serverEnv.NODE_ENV === 'production') {
    throw new Error('seed:demo never runs in production.');
  }
  const options = readOptions();
  const auth = createMonorepoAuth({
    database: createPostgresDb(),
    environment: {
      BETTER_AUTH_URL: serverEnv.BETTER_AUTH_URL,
      BETTER_AUTH_SECRET: serverEnv.BETTER_AUTH_SECRET,
      AUTH_TRUSTED_ORIGINS: serverEnv.AUTH_TRUSTED_ORIGINS,
    },
  });

  const owner = await auth.api.signUpEmail({
    body: {
      email: options.ownerEmail,
      password: options.ownerPassword,
      name: 'Demo Owner',
    },
  });
  const employee = await auth.api.signUpEmail({
    body: {
      email: options.employeeEmail,
      password: options.employeePassword,
      name: 'Demo Employee',
    },
  });
  const company = await auth.api.createOrganization({
    body: {
      name: options.company,
      slug: slugify(options.company),
      userId: owner.user.id,
    },
  });
  if (!company) throw new Error('Company was not created.');
  await auth.api.addMember({
    body: {
      userId: employee.user.id,
      organizationId: company.id,
      role: 'member',
    },
  });

  const summary = {
    companyId: company.id,
    companyName: company.name,
    owner: { userId: owner.user.id, email: options.ownerEmail },
    employee: { userId: employee.user.id, email: options.employeeEmail },
  };
  await mkdir(dirname(OUTPUT_PATH), { recursive: true });
  await writeFile(OUTPUT_PATH, `${JSON.stringify(summary, null, 2)}\n`);
  console.log(`Seeded ${company.name}. Summary written to ${OUTPUT_PATH}`);
}

seed()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
