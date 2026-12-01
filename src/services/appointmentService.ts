import { http } from "./http";
import { IS_MOCK } from "@/config/env";
import type {
  Appointment,
  AppointmentStatus,
  CreateAppointmentRequest,
  Paginated,
} from "@/types";
import { db, delay, makeReference, currentUserId, saveMockAppointments, saveMockNotifications } from "./mock/db";
import { getDoctorSlots } from "./doctorService";

/**
 * Appointment service.
 *
 * IMPORTANT CONTRACT: a successful `createAppointment` call only returns an
 * appointment once the backend (or an authorised provider integration) has
 * accepted it. The UI must never mark a booking confirmed purely because a
 * button was clicked — statuses other than the server's response are never
 * rendered.
 *
 * Integration targets:
 *   POST /api/v1/appointments
 *   GET  /api/v1/appointments/me
 *   POST /api/v1/appointments/{id}/cancel
 *   POST /api/v1/appointments/{id}/reschedule
 */

/** Guards against duplicate submissions while a request is in flight. */
const inFlightCreates = new Set<string>();

export interface CreateAppointmentResult {
  appointment: Appointment;
  /** True when the provider returned an immediate confirmation. */
  providerConfirmed: boolean;
  /** Human-readable note surfaced to the patient. */
  note: string;
}

export async function createAppointment(
  request: CreateAppointmentRequest,
): Promise<CreateAppointmentResult> {
  const dedupeKey = `${request.hospitalId}|${request.slotId ?? request.specialty}`;
  if (inFlightCreates.has(dedupeKey)) {
    throw new Error("We are already processing this booking. Please wait a moment.");
  }
  inFlightCreates.add(dedupeKey);

  try {
    if (IS_MOCK) {
      await delay(1100);

      if (!currentUserId) {
        throw Object.assign(new Error("Your session has expired. Please sign in again."), {
          status: 401,
          code: "UNAUTHENTICATED",
        });
      }

      const hospital = db.hospitals.find((h) => h.id === request.hospitalId);
      if (!hospital) throw new Error("That hospital is no longer in the directory.");

      const patient = db.patientProfile;

      let slot: { start: string; end: string; source: string } | undefined;
      if (request.slotId) {
        const doctor = request.doctorId ? db.doctors.find((d) => d.id === request.doctorId) : undefined;
        if (doctor) {
          const slots = await getDoctorSlots(doctor.id);
          slot = slots.find((s) => s.id === request.slotId && s.available);
        }
        if (!slot) {
          throw Object.assign(
            new Error(
              "That time slot is no longer available. Please choose another time or join the waitlist.",
            ),
            { status: 409, code: "SLOT_UNAVAILABLE" },
          );
        }
      }

      const doctor = request.doctorId ? db.doctors.find((d) => d.id === request.doctorId) : undefined;
      const start = slot?.start ?? new Date(Date.now() + 2 * 864e5).toISOString();
      const end = slot?.end ?? new Date(new Date(start).getTime() + 30 * 60 * 1000).toISOString();

      const liveIntegration = hospital.providerIntegrationStatus === "CONNECTED";
      const appointment: Appointment = {
        id: `apt-${Date.now()}`,
        reference: makeReference(),
        patientId: patient.id,
        patientName: patient.fullName,
        hospitalId: hospital.id,
        hospitalName: hospital.name,
        locality: hospital.locality,
        doctorId: doctor?.id,
        doctorName: doctor?.name,
        specialty: request.specialty,
        slotId: request.slotId,
        start,
        end,
        consultationType: request.consultationType,
        // Live confirmation is only claimed when a real integration accepted it.
        status: liveIntegration ? "CONFIRMED" : "PENDING",
        bookingChannel: liveIntegration ? "LIVE_INTEGRATION" : "DEMONSTRATION",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        confirmationReference: liveIntegration ? makeReference("CONF") : undefined,
        notes: request.patientNotes,
        demoData: true,
      };

      db.appointments.unshift(appointment);
      saveMockAppointments(db.appointments);
      db.notifications.unshift({
        id: `ntf-${Date.now()}`,
        category: "BOOKING_CONFIRMATION",
        title: liveIntegration ? "Appointment confirmed" : "Booking request received",
        body: liveIntegration
          ? `Your appointment at ${hospital.name} has been confirmed by the provider.`
          : `We have received your booking request for ${hospital.name}. It is awaiting provider confirmation.`,
        createdAt: new Date().toISOString(),
        read: false,
        linkTo: `/patient/appointments/${appointment.id}`,
        channels: [{ channel: "IN_APP", status: "DELIVERED" }],
        demoData: true,
      });
      saveMockNotifications(db.notifications);

      return {
        appointment,
        providerConfirmed: liveIntegration,
        note: liveIntegration
          ? "The provider confirmed this appointment."
          : "This booking is awaiting provider confirmation. We will notify you once the hospital confirms it — please do not travel until you receive a confirmation.",
      };
    }

    const appointment = await http.post<Appointment>("/appointments", request);
    return {
      appointment,
      providerConfirmed: appointment.status === "CONFIRMED",
      note:
        appointment.status === "CONFIRMED"
          ? "The provider confirmed this appointment."
          : "This booking is awaiting provider confirmation.",
    };
  } finally {
    inFlightCreates.delete(dedupeKey);
  }
}

export async function getMyAppointments(filter?: "upcoming" | "past"): Promise<Appointment[]> {
  if (IS_MOCK) {
    await delay(340);
    const patientId = db.patientProfile.id;
    const nowMs = Date.now();
    return db.appointments
      .filter((a) => a.patientId === patientId)
      .filter((a) => {
        if (filter === "upcoming") return new Date(a.start).getTime() >= nowMs;
        if (filter === "past") return new Date(a.start).getTime() < nowMs;
        return true;
      })
      .sort((a, b) =>
        filter === "past"
          ? new Date(b.start).getTime() - new Date(a.start).getTime()
          : new Date(a.start).getTime() - new Date(b.start).getTime(),
      )
      .map((a) => ({ ...a }));
  }
  return http.get<Appointment[]>("/appointments/me", { query: { filter } });
}

export async function getAllAppointments(
  params: { hospitalId?: string; status?: AppointmentStatus; page?: number; pageSize?: number } = {},
): Promise<Paginated<Appointment>> {
  if (IS_MOCK) {
    await delay(360);
    const filtered = db.appointments
      .filter((a) => (params.hospitalId ? a.hospitalId === params.hospitalId : true))
      .filter((a) => (params.status ? a.status === params.status : true))
      .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());

    const pageSize = params.pageSize ?? 10;
    const page = Math.max(1, params.page ?? 1);
    const start = (page - 1) * pageSize;
    return {
      items: filtered.slice(start, start + pageSize).map((a) => ({ ...a })),
      page,
      pageSize,
      total: filtered.length,
      totalPages: Math.max(1, Math.ceil(filtered.length / pageSize)),
    };
  }
  return http.get<Paginated<Appointment>>("/appointments", { query: { ...params } });
}

export async function getAppointment(id: string): Promise<Appointment> {
  if (IS_MOCK) {
    await delay(240);
    const found = db.appointments.find((a) => a.id === id);
    if (!found) throw new Error("We could not find that appointment.");
    return { ...found };
  }
  return http.get<Appointment>(`/appointments/${encodeURIComponent(id)}`);
}

/**
 * Cancel an appointment. The status is only updated once the backend (or
 * provider) accepts the cancellation.
 */
export async function cancelAppointment(id: string, reason: string): Promise<Appointment> {
  if (IS_MOCK) {
    await delay(700);
    const found = db.appointments.find((a) => a.id === id);
    if (!found) throw new Error("We could not find that appointment.");
    if (found.status === "CANCELLED" || found.status === "COMPLETED") {
      throw Object.assign(
        new Error(`This appointment is already ${found.status.toLowerCase()} and cannot be cancelled.`),
        { status: 409, code: "INVALID_STATUS" },
      );
    }
    found.status = "CANCELLED";
    found.cancellationReason = reason;
    found.updatedAt = new Date().toISOString();
    saveMockAppointments(db.appointments);
    db.notifications.unshift({
      id: `ntf-${Date.now()}`,
      category: "CANCELLATION",
      title: "Appointment cancelled",
      body: `Your appointment at ${found.hospitalName} has been cancelled.`,
      createdAt: new Date().toISOString(),
      read: false,
      linkTo: "/patient/appointments",
      channels: [{ channel: "IN_APP", status: "DELIVERED" }],
      demoData: true,
    });
    saveMockNotifications(db.notifications);
    return { ...found };
  }
  return http.post<Appointment>(`/appointments/${encodeURIComponent(id)}/cancel`, { reason });
}

/**
 * Reschedule an appointment to a new slot. The previous slot is released only
 * after the backend confirms the new one.
 */
export async function rescheduleAppointment(
  id: string,
  slotId: string,
): Promise<Appointment> {
  if (IS_MOCK) {
    await delay(800);
    const found = db.appointments.find((a) => a.id === id);
    if (!found) throw new Error("We could not find that appointment.");

    const doctor = found.doctorId ? db.doctors.find((d) => d.id === found.doctorId) : undefined;
    const slots = doctor ? await getDoctorSlots(doctor.id) : [];
    const slot = slots.find((s) => s.id === slotId && s.available);
    if (!slot) {
      throw Object.assign(
        new Error("That time slot is no longer available. Please choose another time."),
        { status: 409, code: "SLOT_UNAVAILABLE" },
      );
    }

    found.slotId = slot.id;
    found.start = slot.start;
    found.end = slot.end;
    found.status = found.status === "CONFIRMED" ? "PENDING" : found.status;
    found.updatedAt = new Date().toISOString();
    saveMockAppointments(db.appointments);
    db.notifications.unshift({
      id: `ntf-${Date.now()}`,
      category: "RESCHEDULE",
      title: "Reschedule requested",
      body: `We have requested a new time for your appointment at ${found.hospitalName}.`,
      createdAt: new Date().toISOString(),
      read: false,
      linkTo: "/patient/appointments",
      channels: [{ channel: "IN_APP", status: "DELIVERED" }],
      demoData: true,
    });
    saveMockNotifications(db.notifications);
    return { ...found };
  }
  return http.post<Appointment>(`/appointments/${encodeURIComponent(id)}/reschedule`, { slotId });
}

/** Doctor-facing: appointments on the signed-in doctor's schedule. */
export async function getDoctorAppointments(dateIso: string): Promise<Appointment[]> {
  if (IS_MOCK) {
    await delay(320);
    const doctorId = db.users.find((u) => u.id === currentUserId)?.doctorId;
    if (!doctorId) return [];
    const dayStart = new Date(dateIso);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(dayStart.getTime() + 864e5);
    return db.appointments
      .filter((a) => a.doctorId === doctorId)
      .filter((a) => {
        const start = new Date(a.start).getTime();
        return start >= dayStart.getTime() && start < dayEnd.getTime();
      })
      .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())
      .map((a) => ({ ...a }));
  }
  return http.get<Appointment[]>("/appointments", { query: { date: dateIso, scope: "mine" } });
}

/**
 * Update an appointment status (e.g. Confirm, Complete, or Cancel).
 * Used by doctors and hospital administrators.
 */
export async function updateAppointmentStatus(
  id: string,
  status: AppointmentStatus,
  notes?: string,
): Promise<Appointment> {
  if (IS_MOCK) {
    await delay(500);
    const found = db.appointments.find((a) => a.id === id);
    if (!found) throw new Error("We could not find that appointment.");

    if (found.status === status) {
      return { ...found };
    }

    found.status = status;
    found.updatedAt = new Date().toISOString();

    if (status === "CONFIRMED" && !found.confirmationReference) {
      found.confirmationReference = makeReference("CONF");
    }

    if (status === "CANCELLED" && notes) {
      found.cancellationReason = notes;
    }

    if (notes) {
      found.notes = found.notes ? `${found.notes}\n${notes}` : notes;
    }

    saveMockAppointments(db.appointments);

    const title =
      status === "CONFIRMED"
        ? "Appointment confirmed"
        : status === "COMPLETED"
          ? "Consultation completed"
          : status === "CANCELLED"
            ? "Appointment cancelled"
            : `Appointment ${status.toLowerCase()}`;

    const body =
      status === "CONFIRMED"
        ? `Your appointment at ${found.hospitalName} has been confirmed.`
        : status === "COMPLETED"
          ? `Your appointment at ${found.hospitalName} is marked complete.`
          : status === "CANCELLED"
            ? `Your appointment at ${found.hospitalName} has been cancelled.${notes ? ` Reason: ${notes}` : ""}`
            : `Your appointment status was updated to ${status.toLowerCase()}.`;

    db.notifications.unshift({
      id: `ntf-${Date.now()}`,
      category: status === "CONFIRMED" ? "BOOKING_CONFIRMATION" : status === "CANCELLED" ? "CANCELLATION" : "APPOINTMENT_REMINDER",
      title,
      body,
      createdAt: new Date().toISOString(),
      read: false,
      linkTo: `/patient/appointments/${found.id}`,
      channels: [{ channel: "IN_APP", status: "DELIVERED" }],
      demoData: true,
    });
    saveMockNotifications(db.notifications);

    return { ...found };
  }

  return http.patch<Appointment>(`/appointments/${encodeURIComponent(id)}/status`, {
    status,
    notes,
  });
}
