import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  BadgeCheck,
  Edit3,
  ExternalLink,
  Globe,
  Languages,
  MapPin,
  Save,
  Stethoscope,
  TriangleAlert,
} from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  DemoBadge,
  Dialog,
  FormField,
  Input,
  IntegrationBadge,
  SkeletonCard,
  VerificationBadge,
} from "@/components/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { DataState } from "@/components/common/DataState";
import { doctorService } from "@/services";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import type { Doctor } from "@/types";
import { formatDate } from "@/lib/format";

const CONSULTATION_LABELS: Record<Doctor["consultationTypes"][number], string> = {
  IN_PERSON: "In person",
  VIDEO: "Video",
};

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-navy-500">{label}</dt>
      <dd className="mt-1 text-sm text-navy-800">{children}</dd>
    </div>
  );
}

export function DoctorProfilePage() {
  const { user } = useAuth();
  const toast = useToast();
  const doctorId = user?.doctorId;

  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [languagesInput, setLanguagesInput] = useState("");
  const [experienceInput, setExperienceInput] = useState("");
  const [consultInPerson, setConsultInPerson] = useState(true);
  const [consultVideo, setConsultVideo] = useState(true);

  const load = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    if (!doctorId) {
      setDoctor(null);
      setError(new Error("This account is not linked to a provider profile."));
      setLoading(false);
      return () => {
        cancelled = true;
      };
    }

    doctorService
      .getDoctor(doctorId)
      .then((data) => {
        if (!cancelled) setDoctor(data);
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
  }, [doctorId]);

  useEffect(() => load(), [load]);

  const openEditModal = (profile: Doctor) => {
    setLanguagesInput(profile.languages.join(", "));
    setExperienceInput(profile.yearsOfExperience?.toString() ?? "");
    setConsultInPerson(profile.consultationTypes.includes("IN_PERSON"));
    setConsultVideo(profile.consultationTypes.includes("VIDEO"));
    setEditModalOpen(true);
  };

  const handleSaveProfile = async () => {
    if (!doctorId) return;
    const types: Doctor["consultationTypes"] = [];
    if (consultInPerson) types.push("IN_PERSON");
    if (consultVideo) types.push("VIDEO");
    if (types.length === 0) {
      toast.error("Invalid configuration", "You must offer at least one consultation type.");
      return;
    }

    setSaving(true);
    try {
      const langs = languagesInput
        .split(",")
        .map((l) => l.trim())
        .filter(Boolean);
      const exp = experienceInput.trim() ? parseInt(experienceInput, 10) : undefined;

      const updated = await doctorService.updateDoctorProfile(doctorId, {
        languages: langs,
        yearsOfExperience: Number.isNaN(exp) ? undefined : exp,
        consultationTypes: types,
      });

      setDoctor(updated);
      setEditModalOpen(false);
      toast.success("Profile updated", "Your practice details have been saved.");
    } catch (err) {
      toast.error("Save failed", err instanceof Error ? err.message : "Unable to save profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="My profile"
        description="How your provider profile appears across the platform, and where its data comes from."
        actions={
          doctorId ? (
            <Link to={`/doctors/${doctorId}`}>
              <Button
                variant="outline"
                iconRight={<ExternalLink className="h-4 w-4" aria-hidden="true" />}
              >
                View public listing
              </Button>
            </Link>
          ) : undefined
        }
      />

      <DataState
        loading={loading}
        error={error}
        data={doctor}
        onRetry={load}
        emptyTitle="Provider profile not available"
        emptyDescription="No provider profile was returned for this account. Please contact platform support if this continues."
        loadingFallback={<SkeletonCard lines={5} />}
      >
        {(profile) => (
          <div className="space-y-6">
            <Card>
              <CardHeader
                title={profile.name}
                description={`${profile.specialty} · ${profile.locality}`}
                icon={<Stethoscope className="h-5 w-5" aria-hidden="true" />}
                actions={profile.demoData ? <DemoBadge /> : undefined}
              />
              <CardBody>
                <p className="text-sm leading-relaxed text-navy-600">
                  This is the name and specialty patients see when they search for care. Booking
                  requests, appointment statuses and any future integrations attach to this
                  provider record.
                </p>
              </CardBody>
            </Card>

            <Card>
              <CardHeader
                title="Qualifications"
                description="As recorded on your provider profile."
                icon={<BadgeCheck className="h-5 w-5" aria-hidden="true" />}
                actions={
                  <Badge tone={profile.qualificationVerified ? "brand" : "amber"}>
                    {profile.qualificationVerified ? "Qualifications verified" : "Not verified"}
                  </Badge>
                }
              />
              <CardBody className="space-y-4">
                <p className="text-sm font-medium text-navy-900">
                  {profile.qualifications || "No qualifications recorded"}
                </p>
                {!profile.qualificationVerified && (
                  <p className="flex items-start gap-2 text-sm text-amber-800">
                    <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    These qualifications have not been verified yet, so they are shown as entered
                    and should not be treated as confirmed.
                  </p>
                )}
                <Alert tone="info" title="How qualification verification works">
                  Qualification verification is performed through the platform administration
                  workflow, not from this page. A platform administrator checks the submitted
                  credentials and updates the record; the result then appears here as a verified
                  qualification.
                </Alert>
              </CardBody>
            </Card>

            <Card>
              <CardHeader
                title="Practice details"
                description="Where and how you consult."
                icon={<MapPin className="h-5 w-5" aria-hidden="true" />}
                actions={
                  <Button
                    size="sm"
                    variant="outline"
                    iconLeft={<Edit3 className="h-4 w-4" aria-hidden="true" />}
                    onClick={() => openEditModal(profile)}
                  >
                    Edit details
                  </Button>
                }
              />
              <CardBody>
                <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <Detail label="Hospital">
                    <Link
                      to={`/hospitals/${profile.hospitalId}`}
                      className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:text-brand-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                    >
                      {profile.hospitalName}
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </Detail>
                  <Detail label="Specialty">{profile.specialty}</Detail>
                  <Detail label="Years of experience">
                    {typeof profile.yearsOfExperience === "number"
                      ? `${profile.yearsOfExperience} years`
                      : "Not provided"}
                  </Detail>
                  <Detail label="Consultation types">
                    <span className="flex flex-wrap gap-2">
                      {profile.consultationTypes.map((type) => (
                        <Badge key={type} tone={type === "VIDEO" ? "azure" : "brand"}>
                          {CONSULTATION_LABELS[type]}
                        </Badge>
                      ))}
                    </span>
                  </Detail>
                  <Detail label="Languages">
                    <span className="flex items-center gap-1.5">
                      <Languages className="h-4 w-4 shrink-0 text-navy-400" aria-hidden="true" />
                      {profile.languages.length > 0
                        ? profile.languages.join(", ")
                        : "Not provided"}
                    </span>
                  </Detail>
                  <Detail label="Locality">
                    <span className="flex items-center gap-1.5">
                      <Globe className="h-4 w-4 shrink-0 text-navy-400" aria-hidden="true" />
                      {profile.locality}
                    </span>
                  </Detail>
                </dl>
              </CardBody>
            </Card>

            <Card>
              <CardHeader
                title="Verification & data source"
                description="Where this record came from and when it was last checked."
                icon={<BadgeCheck className="h-5 w-5" aria-hidden="true" />}
              />
              <CardBody>
                <div className="flex flex-wrap items-center gap-2">
                  <VerificationBadge status={profile.verificationStatus} />
                  <IntegrationBadge status={profile.providerIntegrationStatus} />
                  {profile.demoData && <DemoBadge />}
                </div>
                <dl className="mt-5 grid gap-4 sm:grid-cols-2">
                  <Detail label="Data source">{profile.dataSource}</Detail>
                  <Detail label="Last verified">{formatDate(profile.lastVerifiedAt)}</Detail>
                </dl>
              </CardBody>
            </Card>
          </div>
        )}
      </DataState>

      <Dialog
        open={editModalOpen}
        onClose={() => !saving && setEditModalOpen(false)}
        title="Edit practice details"
        description="Update your consultation modalities, spoken languages, and experience."
        busy={saving}
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="outline" disabled={saving} onClick={() => setEditModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              loading={saving}
              iconLeft={<Save className="h-4 w-4" aria-hidden="true" />}
              onClick={handleSaveProfile}
            >
              Save changes
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <FormField
            label="Spoken languages (comma-separated)"
            htmlFor="doctor-languages"
            hint="e.g. English, Telugu, Hindi"
          >
            <Input
              id="doctor-languages"
              value={languagesInput}
              onChange={(e) => setLanguagesInput(e.target.value)}
              placeholder="English, Telugu, Hindi"
            />
          </FormField>

          <FormField
            label="Years of clinical experience"
            htmlFor="doctor-experience"
            hint="Total years practicing in this specialty"
          >
            <Input
              id="doctor-experience"
              type="number"
              min="0"
              max="65"
              value={experienceInput}
              onChange={(e) => setExperienceInput(e.target.value)}
              placeholder="12"
            />
          </FormField>

          <div>
            <label className="block text-sm font-semibold text-navy-900 mb-2">
              Consultation formats offered
            </label>
            <div className="space-y-2">
              <label className="flex items-center gap-2.5 text-sm text-navy-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consultInPerson}
                  onChange={(e) => setConsultInPerson(e.target.checked)}
                  className="rounded border-navy-300 text-brand-600 focus:ring-brand-500/30"
                />
                In-person clinic visits
              </label>
              <label className="flex items-center gap-2.5 text-sm text-navy-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consultVideo}
                  onChange={(e) => setConsultVideo(e.target.checked)}
                  className="rounded border-navy-300 text-brand-600 focus:ring-brand-500/30"
                />
                Video consultations
              </label>
            </div>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
