import { NextRequest, NextResponse, connection } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

// The clinic works in Indian Standard Time (UTC+5:30).
// Availability rules store times as "minutes since midnight" in clinic time.
const CLINIC_OFFSET_MINUTES = 330;

const querySchema = z.object({
  clinicianId: z.string().min(1),
  serviceId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

function timeLabel(minuteOfDay: number) {
  const h = Math.floor(minuteOfDay / 60);
  const m = minuteOfDay % 60;
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

// GET /api/slots?clinicianId=...&serviceId=...&date=YYYY-MM-DD
// Returns the free appointment start times for that doctor, service and day.
export async function GET(req: NextRequest) {
  await connection();

  const parsed = querySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  if (!parsed.success) {
    return NextResponse.json({ error: "Please choose a service, doctor and date" }, { status: 400 });
  }
  const { clinicianId, serviceId, date } = parsed.data;

  const [y, m, d] = date.split("-").map(Number);
  const dayCheck = new Date(Date.UTC(y, m - 1, d));
  if (dayCheck.getUTCMonth() !== m - 1 || dayCheck.getUTCDate() !== d) {
    return NextResponse.json({ error: "That date is not valid" }, { status: 400 });
  }
  const weekday = dayCheck.getUTCDay(); // 0 = Sunday ... 6 = Saturday
  const dayStart = new Date(Date.UTC(y, m - 1, d) - CLINIC_OFFSET_MINUTES * 60_000);
  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60_000);

  // The doctor must really offer this service
  const offer = await prisma.clinicianService.findUnique({
    where: { clinicianId_serviceId: { clinicianId, serviceId } },
    select: {
      service: { select: { durationMinutes: true, isActive: true } },
      clinician: { select: { user: { select: { isActive: true } } } },
    },
  });
  if (!offer || !offer.service.isActive || !offer.clinician.user.isActive) {
    return NextResponse.json({ error: "This doctor does not offer this service" }, { status: 404 });
  }
  const duration = offer.service.durationMinutes;

  const rules = await prisma.availabilityRule.findMany({
    where: { clinicianId, weekday },
    orderBy: { startMinute: "asc" },
  });

  // Active appointments that overlap this day
  const booked = await prisma.appointment.findMany({
    where: {
      clinicianId,
      status: { in: ["REQUESTED", "CONFIRMED"] },
      startTime: { lt: dayEnd },
      endTime: { gt: dayStart },
    },
    select: { startTime: true, endTime: true },
  });

  const now = Date.now();
  const slots: { start: string; end: string; label: string }[] = [];

  for (const rule of rules) {
    for (let minute = rule.startMinute; minute + duration <= rule.endMinute; minute += duration) {
      const start = new Date(dayStart.getTime() + minute * 60_000);
      const end = new Date(start.getTime() + duration * 60_000);

      if (start.getTime() <= now) continue; // already in the past

      let taken = false;
      for (const b of booked) {
        if (b.startTime < end && b.endTime > start) {
          taken = true;
          break;
        }
      }
      if (taken) continue;

      slots.push({ start: start.toISOString(), end: end.toISOString(), label: timeLabel(minute) });
    }
  }

  return NextResponse.json({ slots });
}
