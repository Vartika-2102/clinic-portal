-- Paste into the migration created by:
--   npx prisma migrate dev --create-only --name no_double_booking

CREATE EXTENSION IF NOT EXISTS btree_gist;

-- End time must be after start time
ALTER TABLE "Appointment"
  ADD CONSTRAINT appointment_valid_range CHECK ("endTime" > "startTime");

-- A clinician cannot have two active (REQUESTED/CONFIRMED) appointments that overlap.
-- Works even when two requests arrive at the same moment: one insert fails.
ALTER TABLE "Appointment"
  ADD CONSTRAINT appointment_no_overlap
  EXCLUDE USING gist (
    "clinicianId" WITH =,
    tsrange("startTime", "endTime", '[)') WITH &&
  )
  WHERE (status IN ('REQUESTED', 'CONFIRMED'));