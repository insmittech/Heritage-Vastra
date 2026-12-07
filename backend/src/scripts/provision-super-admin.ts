import 'dotenv/config';
import { PrismaClient, UserRole } from '@prisma/client';
import { hashPassword } from '../lib/auth.js';

const prisma = new PrismaClient();

/**
 * Secure Super Admin Provisioning CLI.
 * Never uses hardcoded publicly known default credentials.
 * Reads SUPER_ADMIN_NAME, SUPER_ADMIN_EMAIL, and SUPER_ADMIN_PASSWORD from env.
 */
async function provisionSuperAdmin() {
  const email = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SUPER_ADMIN_PASSWORD;
  const name = process.env.SUPER_ADMIN_NAME?.trim() || 'Heritage Vastra Owner';

  if (!email || !password) {
    console.error(
      'Missing SUPER_ADMIN_EMAIL or SUPER_ADMIN_PASSWORD environment variables.\n' +
        'Usage: SUPER_ADMIN_EMAIL=owner@domain.com SUPER_ADMIN_PASSWORD="<12+ char strong password>" npm --workspace=backend run admin:provision'
    );
    process.exit(1);
  }

  if (password.length < 12) {
    console.error('SUPER_ADMIN_PASSWORD must be at least 12 characters long.');
    process.exit(1);
  }

  const passwordHash = await hashPassword(password);

  const user = await prisma.user.upsert({
    where: { email },
    update: {
      name,
      passwordHash,
      role: UserRole.SUPER_ADMIN,
      status: 'ACTIVE',
      emailVerified: true,
    },
    create: {
      name,
      email,
      passwordHash,
      role: UserRole.SUPER_ADMIN,
      status: 'ACTIVE',
      emailVerified: true,
    },
  });

  console.log(`Super Admin provisioned securely: ${user.email} (id: ${user.id})`);
}

provisionSuperAdmin()
  .catch((error) => {
    console.error('Super Admin provisioning failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
