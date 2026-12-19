
import {
  PrismaClient,
  Role,
  AppointmentStatus,
  Prisma,
} from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const DEMO_PASSWORD = "Demo@1234"; // synthetic demo accounts only

// A weekday date `offset` days from today at h:m (skips weekends)
function weekday(offset: number, h: number, m: number) {
  const d = new Date();
  d.setDate(d.getDate() + offset);

  while (d.getDay() === 0 || d.getDay() === 6) {
    d.setDate(d.getDate() + (offset >= 0 ? 1 : -1));
  }

  d.setHours(h, m, 0, 0);
  return d;
}

async function main() {
  // Clean in dependency order so the seed is reproducible
  await prisma.auditLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.passwordResetToken.deleteMany();
  await prisma.patientDocument.deleteMany();
  await prisma.enquiryMessage.deleteMany();
  await prisma.enquiry.deleteMany();
  await prisma.visitSummary.deleteMany();
  await prisma.appointmentStatusHistory.deleteMany();
  await prisma.appointment.deleteMany();
  await prisma.availabilityRule.deleteMany();
  await prisma.clinicianService.deleteMany();
  await prisma.service.deleteMany();
  await prisma.clinician.deleteMany();
  await prisma.patient.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  await prisma.user.create({
    data: {
      email: "admin@demo.clinic",
      name: "Asha Admin",
      role: Role.ADMIN,
      passwordHash,
    },
  });

  const reception = await prisma.user.create({
    data: {
      email: "reception@demo.clinic",
      name: "Rahul Reception",
      role: Role.RECEPTIONIST,
      passwordHash,
    },
  });

  const services = await Promise.all(
    [
      {
        name: "General Consultation",
        durationMinutes: 30,
        description: "Routine check-up and advice",
      },
      {
        name: "Dental Check-up",
        durationMinutes: 30,
        description: "Cleaning and oral examination",
      },
      {
        name: "Physiotherapy Session",
        durationMinutes: 60,
        description: "Guided rehab session",
      },
    ].map((data) => prisma.service.create({ data }))
  );

  // Mon–Fri, 09:00–13:00 and 14:00–17:00
  const availability = [1, 2, 3, 4, 5].flatMap((weekday) => [
    { weekday, startMinute: 540, endMinute: 780 },
    { weekday, startMinute: 840, endMinute: 1020 },
  ]);

  const clinicianSeed = [
    {
      email: "dr.mehta@demo.clinic",
      name: "Dr. Kavya Mehta",
      specialization: "General Physician",
      svc: [0],
    },
    {
      email: "dr.khan@demo.clinic",
      name: "Dr. Imran Khan",
      specialization: "Dentist",
      svc: [1],
    },
    {
      email: "dr.iyer@demo.clinic",
      name: "Dr. Neha Iyer",
      specialization: "Physiotherapist",
      svc: [2],
    },
  ];

  const clinicians: Prisma.UserGetPayload<{
    include: { clinician: true };
  }>[] = [];

  for (const c of clinicianSeed) {
    const user = await prisma.user.create({
      data: {
        email: c.email,
        name: c.name,
        role: Role.CLINICIAN,
        passwordHash,
        clinician: {
          create: {
            specialization: c.specialization,
            bio: `${c.name} is a demo ${c.specialization.toLowerCase()}.`,
            services: {
              create: c.svc.map((i) => ({
                serviceId: services[i].id,
              })),
            },
            availability: {
              create: availability,
            },
          },
        },
      },
      include: { clinician: true },
    });

    clinicians.push(user);
  }

  const patientNames = [
    "Aman Verma",
    "Priya Singh",
    "Rohit Gupta",
    "Sana Ali",
    "Vikram Rao",
  ];

  const patients: Prisma.UserGetPayload<{
    include: { patient: true };
  }>[] = [];

  for (const [i, name] of patientNames.entries()) {
    const user = await prisma.user.create({
      data: {
        email: `patient${i + 1}@demo.clinic`,
        name,
        role: Role.PATIENT,
        passwordHash,
        patient: {
          create: {
            dateOfBirth: new Date(1990 + i, i, 10 + i),
            phone: `90000000${i + 10}`,
            consentGivenAt: new Date(),
            consentVersion: "v1",
          },
        },
      },
      include: { patient: true },
    });

    patients.push(user);
  }

  async function book(
    p: number,
    c: number,
    s: number,
    start: Date,
    status: AppointmentStatus
  ) {
    const end = new Date(
      start.getTime() + services[s].durationMinutes * 60_000
    );

    const history: {
      fromStatus: AppointmentStatus | null;
      toStatus: AppointmentStatus;
      changedById: string;
    }[] = [
      {
        fromStatus: null,
        toStatus: AppointmentStatus.REQUESTED,
        changedById: patients[p].id,
      },
    ];

    if (
      status === AppointmentStatus.CONFIRMED ||
      status === AppointmentStatus.COMPLETED
    ) {
      history.push({
        fromStatus: AppointmentStatus.REQUESTED,
        toStatus: AppointmentStatus.CONFIRMED,
        changedById: reception.id,
      });
    }

    if (status === AppointmentStatus.COMPLETED) {
      history.push({
        fromStatus: AppointmentStatus.CONFIRMED,
        toStatus: AppointmentStatus.COMPLETED,
        changedById: clinicians[c].id,
      });
    }

    return prisma.appointment.create({
      data: {
        patientId: patients[p].patient!.id,
        clinicianId: clinicians[c].clinician!.id,
        serviceId: services[s].id,
        startTime: start,
        endTime: end,
        status,
        history: {
          create: history,
        },
      },
    });
  }

  await book(
    0,
    0,
    0,
    weekday(1, 10, 0),
    AppointmentStatus.CONFIRMED
  );

  await book(
    1,
    0,
    0,
    weekday(1, 10, 30),
    AppointmentStatus.REQUESTED
  );

  await book(
    3,
    2,
    2,
    weekday(2, 15, 0),
    AppointmentStatus.REQUESTED
  );

  const past = await book(
    2,
    1,
    1,
    weekday(-3, 11, 0),
    AppointmentStatus.COMPLETED
  );

  await prisma.visitSummary.create({
    data: {
      appointmentId: past.id,
      clinicianId: clinicians[1].clinician!.id,
      notes:
        "Routine dental check-up. No cavities found. Next check-up in 6 months.",
    },
  });

  await prisma.enquiry.create({
    data: {
      patientId: patients[4].patient!.id,
      subject: "Question about physiotherapy timings",
      messages: {
        create: {
          authorId: patients[4].id,
          body: "Are evening physiotherapy slots available?",
        },
      },
    },
  });

  await prisma.notification.create({
    data: {
      userId: patients[0].id,
      type: "APPOINTMENT_CONFIRMED",
      message: "Your appointment has been confirmed.",
      link: "/appointments",
    },
  });

  console.log(
    "Seed complete. All demo accounts use password:",
    DEMO_PASSWORD
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
