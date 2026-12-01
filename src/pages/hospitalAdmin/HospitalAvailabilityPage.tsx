import { useCallback, useEffect, useState } from "react";
import { Clock, Plus, Trash2 } from "lucide-react";
import {
  Alert,
  Button,
  Card,
  DemoBadge,
  Dialog,
  FormField,
  Input,
  IntegrationBadge,
  Select,
  SkeletonList,
} from "@/components/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { DataState } from "@/components/common/DataState";
import { doctorService } from "@/services";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { db } from "@/services/mock/db";
import type { Doctor, DoctorScheduleSlotTemplate } from "@/types";

const FALLBACK_HOSPITAL_ID = "hosp-demo-001";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function HospitalAvailabilityPage() {
  const { user } = useAuth();
  const toast = useToast();
  const hospitalId = user?.hospitalId ?? FALLBACK_HOSPITAL_ID;

  const [doctors, setDoctors] = useState<Doctor[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [templates, setTemplates] = useState<DoctorScheduleSlotTemplate[]>(() => [...db.doctorSchedule]);

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [selectedDoctorId, setSelectedDoctorId] = useState("");
  const [weekday, setWeekday] = useState("1");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("13:00");
  const [durationMinutes, setDurationMinutes] = useState("20");
  const [consultationType, setConsultationType] = useState<"IN_PERSON" | "VIDEO" | "BOTH">("BOTH");
  const [capacity, setCapacity] = useState("10");

  const load = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    doctorService
      .getDoctorsForHospital(hospitalId)
      .then((found) => {
        if (!cancelled) {
          setDoctors(found);
          if (found.length > 0 && !selectedDoctorId) {
            setSelectedDoctorId(found[0].id);
          }
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [hospitalId, selectedDoctorId]);

  useEffect(() => load(), [load]);

  function handleAddTemplate() {
    const newTpl: DoctorScheduleSlotTemplate = {
      id: `sch-${Date.now()}`,
      weekday: Number(weekday),
      start: startTime,
      end: endTime,
      durationMinutes: Number(durationMinutes),
      consultationType,
      capacity: Number(capacity),
    };
    db.doctorSchedule.push(newTpl);
    setTemplates((prev) => [...prev, newTpl]);
    toast.success("Schedule template added", `New ${WEEKDAYS[Number(weekday)]} slot block registered.`);
    setAddModalOpen(false);
  }

  function handleRemoveTemplate(id: string) {
    const idx = db.doctorSchedule.findIndex((t) => t.id === id);
    if (idx >= 0) db.doctorSchedule.splice(idx, 1);
    setTemplates((prev) => prev.filter((t) => t.id !== id));
    toast.info("Template removed", "The recurring slot template has been removed.");
  }

  return (
    <div>
      <PageHeader
        title="Availability & schedule templates"
        description="Weekly recurring schedules for your hospital's doctors."
        actions={
          <Button
            iconLeft={<Plus className="h-4 w-4" aria-hidden="true" />}
            onClick={() => setAddModalOpen(true)}
          >
            Add slot template
          </Button>
        }
      />

      <Alert tone="info" title="Demonstration recurring schedules" className="mb-6">
        Configure recurring consultation blocks and capacity limits. In demonstration mode, these
        templates reflect provider schedule patterns. When connected to the Spring Boot schedule service,
        these rules automatically generate bookable slots for patients.
      </Alert>

      <div>
        <DataState
          loading={loading}
          error={error}
          data={doctors}
          onRetry={load}
          emptyTitle="No doctors to schedule"
          emptyDescription="Once doctors are listed on this hospital's roster, their weekly schedule templates will appear here."
          loadingFallback={<SkeletonList count={4} />}
        >
          {(items) => (
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((doctor) => {
                const docTemplates = templates;
                return (
                  <li key={doctor.id}>
                    <Card className="h-full p-5 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h2 className="truncate text-base font-semibold text-navy-900">
                              {doctor.name}
                            </h2>
                            <p className="mt-0.5 truncate text-sm text-navy-500">{doctor.specialty}</p>
                          </div>
                          {doctor.demoData && <DemoBadge />}
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <IntegrationBadge status={doctor.providerIntegrationStatus} />
                        </div>

                        <div className="mt-4 space-y-2">
                          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-navy-500">
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                            Active Recurring Blocks ({docTemplates.length})
                          </p>
                          {docTemplates.length > 0 ? (
                            <ul className="divide-y divide-navy-100 rounded-xl border border-navy-100 bg-surface-subtle">
                              {docTemplates.map((t) => (
                                <li key={t.id} className="p-2.5 text-xs flex items-center justify-between">
                                  <div>
                                    <span className="font-semibold text-navy-900">{WEEKDAYS[t.weekday]}: </span>
                                    <span className="text-navy-700">{t.start} – {t.end}</span>
                                    <div className="text-navy-500 mt-0.5">
                                      {t.durationMinutes}m slots · Cap: {t.capacity} · {t.consultationType}
                                    </div>
                                  </div>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => handleRemoveTemplate(t.id)}
                                    aria-label="Remove template"
                                  >
                                    <Trash2 className="h-3.5 w-3.5 text-navy-400 hover:text-red-600" />
                                  </Button>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <div className="rounded-xl border border-navy-100 bg-surface-subtle px-4 py-3 text-sm text-navy-500">
                              No recurring templates configured.
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-navy-100">
                        <Button
                          size="sm"
                          variant="outline"
                          className="w-full"
                          onClick={() => {
                            setSelectedDoctorId(doctor.id);
                            setAddModalOpen(true);
                          }}
                        >
                          + Add block
                        </Button>
                      </div>
                    </Card>
                  </li>
                );
              })}
            </ul>
          )}
        </DataState>
      </div>

      {addModalOpen && (
        <Dialog
          open
          onClose={() => setAddModalOpen(false)}
          title="Add Schedule Slot Template"
          description="Define a weekly recurring schedule block for appointments."
          footer={
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setAddModalOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleAddTemplate}>
                Save template
              </Button>
            </div>
          }
        >
          <div className="space-y-4">
            {doctors && doctors.length > 0 && (
              <FormField label="Doctor" htmlFor="doctor-select" required>
                <Select
                  id="doctor-select"
                  value={selectedDoctorId}
                  onChange={(e) => setSelectedDoctorId(e.target.value)}
                >
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>{d.name} ({d.specialty})</option>
                  ))}
                </Select>
              </FormField>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Day of week" htmlFor="weekday-select" required>
                <Select
                  id="weekday-select"
                  value={weekday}
                  onChange={(e) => setWeekday(e.target.value)}
                >
                  <option value="1">Monday</option>
                  <option value="2">Tuesday</option>
                  <option value="3">Wednesday</option>
                  <option value="4">Thursday</option>
                  <option value="5">Friday</option>
                  <option value="6">Saturday</option>
                  <option value="0">Sunday</option>
                </Select>
              </FormField>

              <FormField label="Consultation type" htmlFor="type-select" required>
                <Select
                  id="type-select"
                  value={consultationType}
                  onChange={(e) => setConsultationType(e.target.value as "IN_PERSON" | "VIDEO" | "BOTH")}
                >
                  <option value="BOTH">Both In-person and Video</option>
                  <option value="IN_PERSON">In-person only</option>
                  <option value="VIDEO">Video consultation only</option>
                </Select>
              </FormField>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Start time" htmlFor="start-time" required>
                <Input
                  id="start-time"
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                />
              </FormField>

              <FormField label="End time" htmlFor="end-time" required>
                <Input
                  id="end-time"
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                />
              </FormField>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Slot duration (minutes)" htmlFor="duration-input" required>
                <Input
                  id="duration-input"
                  type="number"
                  min={10}
                  max={120}
                  step={5}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                />
              </FormField>

              <FormField label="Patient capacity" htmlFor="capacity-input" required>
                <Input
                  id="capacity-input"
                  type="number"
                  min={1}
                  max={50}
                  value={capacity}
                  onChange={(e) => setCapacity(e.target.value)}
                />
              </FormField>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
}
