import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarDays, Clock, FlaskConical, Info } from "lucide-react";
import {
  Alert,
  Badge,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  ErrorState,
  SkeletonList,
  Tabs,
} from "@/components/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { doctorService } from "@/services";
import { useAuth } from "@/context/AuthContext";
import type { DoctorSlot } from "@/types";
import { formatLongDate, formatTime, toDateInputValue } from "@/lib/format";

interface RangeOption {
  id: string;
  label: string;
  days: number;
}

const RANGES: RangeOption[] = [
  { id: "1", label: "Today", days: 1 },
  { id: "3", label: "Next 3 days", days: 3 },
  { id: "7", label: "Next 7 days", days: 7 },
];

const CONSULTATION_LABELS: Record<DoctorSlot["consultationType"], string> = {
  IN_PERSON: "In person",
  VIDEO: "Video",
};

/** Local midnights from today for `count` consecutive days. */
function buildNextDays(count: number): Date[] {
  const days: Date[] = [];
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  for (let i = 0; i < count; i += 1) {
    days.push(new Date(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return days;
}

interface DayGroup {
  key: string;
  date: Date;
  slots: DoctorSlot[];
}

export function DoctorSchedulePage() {
  const { user } = useAuth();
  const doctorId = user?.doctorId;

  const dayList = useMemo(() => buildNextDays(7), []);
  const [slots, setSlots] = useState<DoctorSlot[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [rangeId, setRangeId] = useState("7");

  const load = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    if (!doctorId) {
      setSlots([]);
      setError(new Error("This account is not linked to a provider profile."));
      setLoading(false);
      return () => {
        cancelled = true;
      };
    }

    const from = dayList[0].toISOString();
    const lastDay = dayList[dayList.length - 1];
    const to = new Date(lastDay.getTime() + 86_400_000 - 1).toISOString();

    doctorService
      .getDoctorSlots(doctorId, { from, to })
      .then((data) => {
        if (!cancelled) setSlots(data);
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
  }, [doctorId, dayList]);

  useEffect(() => load(), [load]);

  const dayGroups = useMemo<DayGroup[]>(() => {
    if (!slots) return [];
    return dayList.map((date) => {
      const key = toDateInputValue(date);
      return {
        key,
        date,
        slots: slots.filter((slot) => toDateInputValue(new Date(slot.start)) === key),
      };
    });
  }, [dayList, slots]);

  const rangeDays = RANGES.find((range) => range.id === rangeId)?.days ?? 7;
  const visibleDays = dayGroups.slice(0, rangeDays);
  const visibleSlotCount = visibleDays.reduce((sum, day) => sum + day.slots.length, 0);
  const rangeLabel = RANGES.find((range) => range.id === rangeId)?.label ?? "Next 7 days";

  const tabItems = RANGES.map((range) => ({
    id: range.id,
    label: range.label,
  }));

  return (
    <div>
      <PageHeader
        title="Weekly schedule"
        description="Your availability for the next seven days, grouped by day exactly as the slot service reports it."
      />

      {loading && <SkeletonList count={3} />}

      {!loading && !!error && (
        <ErrorState
          title="We could not load your schedule"
          description={error instanceof Error ? error.message : "Something went wrong."}
          onRetry={load}
        />
      )}

      {!loading && !error && slots && (
        <div className="space-y-6">
          <Alert tone="info" title="Recurring schedule templates are read-only in this build">
            Weekly recurring templates — weekday blocks, slot durations and capacity — are stored
            by the backend schedule service and connect to it in a later phase. They cannot be
            edited here. The availability below is read directly from the slot service.
          </Alert>

          <Tabs
            label="Filter schedule by day range"
            items={tabItems}
            active={rangeId}
            onChange={setRangeId}
          />

          {visibleSlotCount === 0 ? (
            <EmptyState
              icon={<CalendarDays className="h-6 w-6" aria-hidden="true" />}
              title={`No availability ${rangeDays === 1 ? "today" : `in the ${rangeLabel.toLowerCase()}`}`}
              description="No slots were returned for this period. Slots only appear when a connected provider reports them — nothing is generated to fill the gap. Switch the range above or check again later."
            />
          ) : (
            <div className="space-y-4">
              {visibleDays.map((group) => {
                const openCount = group.slots.filter((slot) => slot.available).length;
                return (
                  <Card key={group.key}>
                    <CardHeader
                      title={formatLongDate(group.date)}
                      description={`${group.slots.length} slot${
                        group.slots.length === 1 ? "" : "s"
                      } reported · ${openCount} open`}
                      icon={<CalendarDays className="h-5 w-5" aria-hidden="true" />}
                    />
                    <CardBody>
                      {group.slots.length === 0 ? (
                        <p className="text-sm text-navy-500">
                          No availability published for this day.
                        </p>
                      ) : (
                        <ul className="divide-y divide-navy-100">
                          {group.slots.map((slot) => (
                            <li
                              key={slot.id}
                              className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                            >
                              <div className="flex items-center gap-2 text-sm font-semibold text-navy-900">
                                <Clock
                                  className="h-4 w-4 shrink-0 text-navy-400"
                                  aria-hidden="true"
                                />
                                {formatTime(slot.start)}
                                <span className="font-normal text-navy-500">
                                  – {formatTime(slot.end)}
                                </span>
                              </div>
                              <div className="flex shrink-0 flex-wrap items-center gap-2">
                                <Badge tone={slot.consultationType === "VIDEO" ? "azure" : "brand"}>
                                  {CONSULTATION_LABELS[slot.consultationType]}
                                </Badge>
                                <Badge tone={slot.available ? "brand" : "neutral"}>
                                  {slot.available ? "Open" : "Booked"}
                                </Badge>
                                {slot.source === "DEMONSTRATION" && (
                                  <Badge
                                    tone="amber"
                                    icon={
                                      <FlaskConical className="h-3 w-3" aria-hidden="true" />
                                    }
                                  >
                                    Demonstration availability
                                  </Badge>
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </CardBody>
                  </Card>
                );
              })}
            </div>
          )}

          <p className="flex items-start gap-2 text-xs text-navy-500">
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            Demonstration availability is generated sample content, not real open time. Only
            slots marked as provider integration come from a connected system.
          </p>
        </div>
      )}
    </div>
  );
}
