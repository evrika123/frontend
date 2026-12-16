import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'cypress';

const require = createRequire(import.meta.url);
const currentDir = path.dirname(fileURLToPath(import.meta.url));
const backendDir = path.resolve(currentDir, '../backend');

const dotenv = require(path.join(backendDir, 'node_modules/dotenv')) as {
  config: (options: { path: string }) => void;
};
const { PrismaClient } = require(path.join(backendDir, 'node_modules/@prisma/client')) as {
  PrismaClient: new (options?: { datasources?: { db: { url: string } } }) => {
    $executeRawUnsafe: (sql: string) => Promise<number>;
    $disconnect: () => Promise<void>;
    users: {
      findUnique: (args: unknown) => Promise<{ id: string; is_suspended_until: Date | null } | null>;
      count: (args?: unknown) => Promise<number>;
      upsert: (args: unknown) => Promise<unknown>;
      updateMany: (args: unknown) => Promise<unknown>;
      deleteMany: (args: unknown) => Promise<unknown>;
    };
    facility: {
      count: (args?: unknown) => Promise<number>;
      upsert: (args: unknown) => Promise<{ id: string }>;
      deleteMany: (args: unknown) => Promise<unknown>;
    };
    time_slots: {
      count: (args?: unknown) => Promise<number>;
      create: (args: unknown) => Promise<{ id: string }>;
      createMany: (args: unknown) => Promise<unknown>;
      findFirst: (args: unknown) => Promise<{ id: string } | null>;
      deleteMany: (args: unknown) => Promise<unknown>;
    };
    bookings: {
      findFirst: (args: unknown) => Promise<{ id: string; status: string; check_in_at: Date | null } | null>;
      findUnique: (args: unknown) => Promise<{ id: string; status: string; check_in_at: Date | null; pin_code: string } | null>;
      create: (args: unknown) => Promise<{ id: string }>;
      deleteMany: (args: unknown) => Promise<unknown>;
    };
    waitlist_entries: {
      findMany: (args: unknown) => Promise<Array<{ id: string; position: number; status: string; users: { full_name: string } }>>;
      deleteMany: (args: unknown) => Promise<unknown>;
    };
    penalties: {
      findMany: (args: unknown) => Promise<Array<{ id: string; booking_id: string; expires_at: Date; reason: string }>>;
      create: (args: unknown) => Promise<{ id: string }>;
      deleteMany: (args: unknown) => Promise<unknown>;
    };
    academic_blocks: {
      deleteMany: (args: unknown) => Promise<unknown>;
    };
  };
};

dotenv.config({ path: path.join(backendDir, '.env') });

const { beforeRunHook, afterRunHook } = require('cypress-mochawesome-reporter/lib') as {
  beforeRunHook: (details: unknown) => Promise<void>;
  afterRunHook: () => Promise<void>;
};

const buildDatabaseUrl = (): string | undefined => {
  const raw = process.env.DATABASE_URL;
  if (!raw) return undefined;
  try {
    const parsed = new URL(raw);
    if (parsed.hostname.includes('pooler.supabase.com') && (!parsed.port || parsed.port === '5432')) {
      parsed.port = '6543';
      parsed.searchParams.set('pgbouncer', 'true');
    }
    parsed.searchParams.set('connection_limit', '1');
    parsed.searchParams.set('pool_timeout', '20');
    return parsed.toString();
  } catch {
    return raw;
  }
};

type CypressPrisma = InstanceType<typeof PrismaClient>;
let prismaInstance: CypressPrisma | null = null;

const getPrisma = (): CypressPrisma => {
  if (!prismaInstance) {
    const url = buildDatabaseUrl();
    prismaInstance = new PrismaClient(url ? { datasources: { db: { url } } } : undefined);
  }
  return prismaInstance;
};

const resetPrisma = async (): Promise<void> => {
  if (prismaInstance) {
    await prismaInstance.$disconnect().catch(() => {});
    prismaInstance = null;
  }
};

const TRANSIENT_DB_ERRORS = [
  'closed the connection',
  'ECONNRESET',
  'terminating connection',
  'Timed out fetching a new connection',
  "Can't reach database server",
  'P1001',
  'P1017',
  'P2024',
];

const runWithPrisma = async <T>(fn: (prisma: CypressPrisma) => Promise<T>): Promise<T> => {
  try {
    return await fn(getPrisma());
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (TRANSIENT_DB_ERRORS.some((token) => msg.includes(token))) {
      await resetPrisma();
      return fn(getPrisma());
    }
    throw err;
  }
};

export const CY_USERS = {
  student1: {
    id: 'c1000001-1111-4111-8111-000000000001',
    email: 'cy.student1@student.usv.ro',
    fullName: 'Student Unu Cypress',
    role: 'STUDENT',
    reg: 'CY3141A',
  },
  student2: {
    id: 'c1000002-2222-4222-8222-000000000002',
    email: 'cy.student2@student.usv.ro',
    fullName: 'Student Doi Cypress',
    role: 'STUDENT',
    reg: 'CY3142A',
  },
  student3: {
    id: 'c1000003-3333-4333-8333-000000000003',
    email: 'cy.student3@student.usv.ro',
    fullName: 'Student Trei Cypress',
    role: 'STUDENT',
    reg: 'CY3143A',
  },
  prof1: {
    id: 'c1000004-4444-4444-8444-000000000004',
    email: 'cy.prof1@usv.ro',
    fullName: 'Prof Unu Cypress',
    role: 'PROFESSOR',
    reg: null,
  },
  prof2: {
    id: 'c1000005-5555-4555-8555-000000000005',
    email: 'cy.prof2@usv.ro',
    fullName: 'Prof Doi Cypress',
    role: 'PROFESSOR',
    reg: null,
  },
  admin: {
    id: 'c1000006-6666-4666-8666-000000000006',
    email: 'cy.admin@usv.ro',
    fullName: 'Admin Cypress',
    role: 'ADMIN',
    reg: null,
  },
} as const;

export const CY_FACILITIES = {
  exclusive: {
    id: 'fc000001-aaaa-4b00-8000-000000000001',
    name: 'Teren Test Cypress',
    type: 'TENNIS',
    maxCapacity: 1,
    isExclusive: true,
  },
  concurrent: {
    id: 'fc000002-aaaa-4b00-8000-000000000002',
    name: 'Bazin Test Cypress',
    type: 'POOL',
    maxCapacity: 2,
    isExclusive: false,
  },
} as const;

const CY_USER_IDS = Object.values(CY_USERS).map((u) => u.id);
const CY_FACILITY_IDS = Object.values(CY_FACILITIES).map((f) => f.id);
const CY_CHECKIN_SLOT_ID = '5c000001-aaaa-4b00-8000-000000000001';
// Demo-only bcryptjs hash (cost 10) pentru parola "test123"
const CY_PASSWORD_HASH = '$2b$10$K91DqN9VLF.OsJ.ZouA6tu90w6gzIJ2YKIZUSdIVoJA6c.MDGI1TC';

const buildDefaultSlots = (facilityId: string) => {
  const rows: Array<{
    facility_id: string;
    day_of_week: number;
    start_time: Date;
    end_time: Date;
  }> = [];
  for (let dayOfWeek = 1; dayOfWeek <= 7; dayOfWeek += 1) {
    for (let hour = 8; hour <= 20; hour += 1) {
      const start = String(hour).padStart(2, '0');
      const end = String(hour + 1).padStart(2, '0');
      rows.push({
        facility_id: facilityId,
        day_of_week: dayOfWeek,
        start_time: new Date(`1970-01-01T${start}:00:00.000Z`),
        end_time: new Date(`1970-01-01T${end}:00:00.000Z`),
      });
    }
  }
  return rows;
};

const clearOperationalData = async (prisma: CypressPrisma) => {
  await prisma.penalties.deleteMany({ where: { user_id: { in: CY_USER_IDS } } });
  await prisma.waitlist_entries.deleteMany({
    where: {
      OR: [
        { user_id: { in: CY_USER_IDS } },
        { time_slots: { facility_id: { in: CY_FACILITY_IDS } } },
      ],
    },
  });
  await prisma.bookings.deleteMany({
    where: {
      OR: [
        { user_id: { in: CY_USER_IDS } },
        { time_slots: { facility_id: { in: CY_FACILITY_IDS } } },
      ],
    },
  });
  await prisma.academic_blocks.deleteMany({
    where: {
      OR: [
        { professor_id: { in: CY_USER_IDS } },
        { time_slots: { facility_id: { in: CY_FACILITY_IDS } } },
      ],
    },
  });
  await prisma.time_slots.deleteMany({
    where: { id: CY_CHECKIN_SLOT_ID },
  });
  await prisma.users.updateMany({
    where: { id: { in: CY_USER_IDS } },
    data: { is_suspended_until: null },
  });
};

const ensureSeedData = async (prisma: CypressPrisma) => {
  for (const u of Object.values(CY_USERS)) {
    await prisma.users.upsert({
      where: { id: u.id },
      update: {
        email: u.email,
        password_hash: CY_PASSWORD_HASH,
        full_name: u.fullName,
        role: u.role,
        is_suspended_until: null,
      },
      create: {
        id: u.id,
        email: u.email,
        password_hash: CY_PASSWORD_HASH,
        full_name: u.fullName,
        role: u.role,
        registration_number: u.reg,
        department: 'Cypress QA',
      },
    });
  }

  for (const f of Object.values(CY_FACILITIES)) {
    await prisma.facility.upsert({
      where: { id: f.id },
      update: {
        name: f.name,
        type: f.type,
        maxCapacity: f.maxCapacity,
        isExclusive: f.isExclusive,
      },
      create: {
        id: f.id,
        name: f.name,
        type: f.type,
        maxCapacity: f.maxCapacity,
        isExclusive: f.isExclusive,
      },
    });
    await prisma.time_slots.createMany({
      data: buildDefaultSlots(f.id),
      skipDuplicates: true,
    });
  }
};

const hasCompleteSeedData = async (prisma: CypressPrisma): Promise<boolean> => {
  const usersCount = await prisma.users.count({
    where: { id: { in: CY_USER_IDS }, password_hash: CY_PASSWORD_HASH },
  });
  if (usersCount < CY_USER_IDS.length) return false;
  const facilitiesCount = await prisma.facility.count({ where: { id: { in: CY_FACILITY_IDS } } });
  if (facilitiesCount < CY_FACILITY_IDS.length) return false;
  const slotsCount = await prisma.time_slots.count({ where: { facility_id: { in: CY_FACILITY_IDS } } });
  return slotsCount >= CY_FACILITY_IDS.length * 91;
};

const cleanupFixturesImpl = async (): Promise<void> => {
  try {
    await runWithPrisma(async (prisma) => {
      await clearOperationalData(prisma);
      await prisma.facility.deleteMany({
        where: {
          OR: [
            { id: { in: CY_FACILITY_IDS } },
            { name: { startsWith: 'Teren Baschet Cypress' } },
          ],
        },
      });
      await prisma.users.deleteMany({
        where: { id: { in: CY_USER_IDS } },
      });
    });
  } finally {
    await resetPrisma();
  }
};

export default defineConfig({
  reporter: 'cypress-mochawesome-reporter',
  reporterOptions: {
    charts: true,
    reportPageTitle: 'Campus Sports Booking USV – Raport E2E Cypress',
    embeddedScreenshots: true,
    inlineAssets: true,
    saveAllAttempts: false,
  },
  e2e: {
    baseUrl: 'http://localhost:5173',
    viewportWidth: 1280,
    viewportHeight: 800,
    defaultCommandTimeout: 15000,
    requestTimeout: 15000,
    video: false,
    screenshotOnRunFailure: true,
    setupNodeEvents(on) {
      on('before:run', async (details) => {
        await beforeRunHook(details);
      });

      on('after:run', async () => {
        try {
          await cleanupFixturesImpl();
        } finally {
          await afterRunHook();
        }
      });

      on('task', {
        seedCypressFixtures() {
          return runWithPrisma(async (prisma) => {
            await clearOperationalData(prisma);
            if (!(await hasCompleteSeedData(prisma))) {
              await ensureSeedData(prisma);
            }

            return {
              users: CY_USERS,
              facilities: CY_FACILITIES,
            };
          });
        },

        resetCypressFixtures() {
          return runWithPrisma(async (prisma) => {
            await clearOperationalData(prisma);
            await prisma.facility.deleteMany({
              where: { name: { startsWith: 'Teren Baschet Cypress' } },
            });
            if (!(await hasCompleteSeedData(prisma))) {
              await ensureSeedData(prisma);
            }
            return null;
          });
        },

        seedPastBookingForNoShow(
          args: { userId?: string; facilityId?: string; hour?: string; daysAgo?: number } = {},
        ) {
          return runWithPrisma(async (prisma) => {
            const userId = args.userId ?? CY_USERS.student1.id;
            const facilityId = args.facilityId ?? CY_FACILITIES.exclusive.id;
            const hour = args.hour ?? '10:00';
            const daysAgo = args.daysAgo ?? 1;

            // Calculăm data trecută în fusul orar Europe/Bucharest pentru ca slotul să fie sigur expirat (+15 min)
            const targetDate = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
            const formatter = new Intl.DateTimeFormat('en-CA', {
              timeZone: 'Europe/Bucharest',
              year: 'numeric',
              month: '2-digit',
              day: '2-digit',
            });
            const dateStr = formatter.format(targetDate);
            const bookingDate = new Date(`${dateStr}T00:00:00.000Z`);
            const dayOfWeek = bookingDate.getUTCDay() || 7;

            const slot = await prisma.time_slots.findFirst({
              where: {
                facility_id: facilityId,
                day_of_week: dayOfWeek,
                start_time: new Date(`1970-01-01T${hour}:00.000Z`),
              },
            });
            if (!slot) throw new Error(`Slot negăsit pentru seedPastBookingForNoShow (${dateStr} ${hour})`);

            let pinCode = '9421';
            for (let candidate = 9400; candidate <= 9999; candidate += 1) {
              const p = String(candidate);
              const exists = await prisma.bookings.findFirst({
                where: { pin_code: p, status: 'CONFIRMED' },
                select: { id: true },
              });
              if (!exists) {
                pinCode = p;
                break;
              }
            }

            const created = await prisma.bookings.create({
              data: {
                user_id: userId,
                slot_id: slot.id,
                booking_date: bookingDate,
                status: 'CONFIRMED',
                pin_code: pinCode,
              },
            });

            return {
              bookingId: created.id,
              pinCode,
              bookingDate: dateStr,
              hour,
            };
          });
        },

        seedCheckInWindowBooking(
          args: { userId?: string; facilityId?: string } = {},
        ) {
          return runWithPrisma(async (prisma) => {
            const userId = args.userId ?? CY_USERS.student3.id;
            const facilityId = args.facilityId ?? CY_FACILITIES.exclusive.id;

            const parts = new Intl.DateTimeFormat('en-CA', {
              timeZone: 'Europe/Bucharest',
              year: 'numeric',
              month: '2-digit',
              day: '2-digit',
              hour: '2-digit',
              minute: '2-digit',
              hourCycle: 'h23',
            }).formatToParts(new Date());
            const get = (type: Intl.DateTimeFormatPartTypes) =>
              parts.find((p) => p.type === type)?.value ?? '00';
            const dateStr = `${get('year')}-${get('month')}-${get('day')}`;
            const hourNum = Number(get('hour'));
            let minuteNum = Number(get('minute'));
            if (hourNum === 23 && minuteNum >= 59) {
              minuteNum = 58;
            }
            const startHH = String(hourNum).padStart(2, '0');
            const startMM = String(minuteNum).padStart(2, '0');
            const endTimeStr =
              hourNum === 23
                ? '23:59:00'
                : `${String(hourNum + 1).padStart(2, '0')}:${startMM}:00`;
            const startTimeStr = `${startHH}:${startMM}:00`;

            const bookingDate = new Date(`${dateStr}T00:00:00.000Z`);
            const dayOfWeek = bookingDate.getUTCDay() || 7;
            const startTime = new Date(`1970-01-01T${startTimeStr}.000Z`);
            const endTime = new Date(`1970-01-01T${endTimeStr}.000Z`);

            let slot = await prisma.time_slots.findFirst({
              where: {
                facility_id: facilityId,
                day_of_week: dayOfWeek,
                start_time: startTime,
              },
            });
            if (!slot) {
              await prisma.bookings.deleteMany({ where: { slot_id: CY_CHECKIN_SLOT_ID } });
              await prisma.time_slots.deleteMany({ where: { id: CY_CHECKIN_SLOT_ID } });
              slot = await prisma.time_slots.create({
                data: {
                  id: CY_CHECKIN_SLOT_ID,
                  facility_id: facilityId,
                  day_of_week: dayOfWeek,
                  start_time: startTime,
                  end_time: endTime,
                },
              });
            }

            await prisma.bookings.deleteMany({
              where: { user_id: userId, slot_id: slot.id, booking_date: bookingDate },
            });

            let pinCode = '8801';
            for (let candidate = 8800; candidate <= 9399; candidate += 1) {
              const p = String(candidate);
              const exists = await prisma.bookings.findFirst({
                where: { pin_code: p, status: 'CONFIRMED' },
                select: { id: true },
              });
              if (!exists) {
                pinCode = p;
                break;
              }
            }

            const created = await prisma.bookings.create({
              data: {
                user_id: userId,
                slot_id: slot.id,
                booking_date: bookingDate,
                status: 'CONFIRMED',
                pin_code: pinCode,
              },
            });

            return {
              bookingId: created.id,
              pinCode,
              bookingDate: dateStr,
              hour: `${startHH}:${startMM}`,
            };
          });
        },

        suspendUserForTest(args: { userId: string; days?: number }) {
          return runWithPrisma(async (prisma) => {
            const until = new Date(Date.now() + (args.days ?? 14) * 24 * 60 * 60 * 1000);
            await prisma.users.updateMany({
              where: { id: args.userId },
              data: { is_suspended_until: until },
            });
            return { isSuspendedUntil: until.toISOString() };
          });
        },

        getDbVerification(args: { bookingId?: string; userId?: string; facilityId?: string; bookingDate?: string }) {
          return runWithPrisma(async (prisma) => {
            const booking = args.bookingId
              ? await prisma.bookings.findUnique({ where: { id: args.bookingId } })
              : null;
            const userRecord = args.userId
              ? await prisma.users.findUnique({ where: { id: args.userId } })
              : null;
            const penalties = args.userId
              ? await prisma.penalties.findMany({ where: { user_id: args.userId } })
              : [];
            const waitlist = args.facilityId && args.bookingDate
              ? await prisma.waitlist_entries.findMany({
                  where: {
                    booking_date: new Date(`${args.bookingDate}T00:00:00.000Z`),
                    time_slots: { facility_id: args.facilityId },
                  },
                  include: { users: { select: { full_name: true } } },
                  orderBy: { position: 'asc' },
                })
              : [];

            return {
              booking: booking
                ? {
                    id: booking.id,
                    status: booking.status,
                    checkInAt: booking.check_in_at?.toISOString() ?? null,
                    pinCode: booking.pin_code,
                  }
                : null,
              user: userRecord
                ? {
                    id: userRecord.id,
                    isSuspendedUntil: userRecord.is_suspended_until?.toISOString() ?? null,
                  }
                : null,
              penalties: penalties.map((p) => ({
                id: p.id,
                bookingId: p.booking_id,
                expiresAt: p.expires_at.toISOString(),
                reason: p.reason,
              })),
              waitlist: waitlist.map((w) => ({
                id: w.id,
                position: w.position,
                status: w.status,
                fullName: w.users.full_name,
              })),
            };
          });
        },

        async cleanupCypressFixtures() {
          await cleanupFixturesImpl();
          return null;
        },
      });
    },
  },
});
