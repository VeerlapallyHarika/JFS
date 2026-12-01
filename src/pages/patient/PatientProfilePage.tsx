import { useCallback, useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircle, Save, ShieldCheck, UserRound } from "lucide-react";
import {
  Alert,
  Button,
  Card,
  CardBody,
  CardHeader,
  ErrorState,
  FormField,
  Input,
  Select,
  SkeletonList,
  Textarea,
} from "@/components/ui";
import { PageHeader } from "@/components/common/PageHeader";
import { useToast } from "@/context/ToastContext";
import { patientService } from "@/services";
import type { Sex } from "@/types";

const profileSchema = z.object({
  fullName: z.string().min(2, "Enter your full name."),
  email: z.string().email("That does not look like a valid email address."),
  phone: z
    .string()
    .optional()
    .refine((value) => !value || /^[+\d][\d\s-]{7,}$/.test(value), {
      message: "Enter a valid phone number.",
    }),
  dateOfBirth: z.string().optional(),
  sex: z.enum(["female", "male", "other", "prefer_not_to_say"]).optional(),
  bloodGroup: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  emergencyContactName: z.string().optional(),
  emergencyContactPhone: z.string().optional(),
  healthContext: z.string().max(1500, "Please keep this under 1500 characters.").optional(),
  knownConditions: z.string().optional(),
  currentMedications: z.string().optional(),
  allergies: z.string().optional(),
});

type ProfileValues = z.infer<typeof profileSchema>;

function toList(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function PatientProfilePage() {
  const toast = useToast();

  const {
    register,
    handleSubmit,
    setError,
    reset,
    control,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      dateOfBirth: "",
      sex: undefined,
      bloodGroup: "",
      city: "",
      state: "",
      emergencyContactName: "",
      emergencyContactPhone: "",
      healthContext: "",
      knownConditions: "",
      currentMedications: "",
      allergies: "",
    },
  });

  const load = useCallback(() => {
    patientService
      .getMyProfile()
      .then((profile) => {
        reset({
          fullName: profile.fullName,
          email: profile.email,
          phone: profile.phone ?? "",
          dateOfBirth: profile.dateOfBirth ?? "",
          sex: profile.sex,
          bloodGroup: profile.bloodGroup ?? "",
          city: profile.city ?? "",
          state: profile.state ?? "",
          emergencyContactName: profile.emergencyContactName ?? "",
          emergencyContactPhone: profile.emergencyContactPhone ?? "",
          healthContext: profile.healthContext ?? "",
          knownConditions: (profile.knownConditions ?? []).join(", "),
          currentMedications: (profile.currentMedications ?? []).join(", "),
          allergies: (profile.allergies ?? []).join(", "),
        });
      })
      .catch((error) => {
        setError("root", {
          message: error instanceof Error ? error.message : "We could not load your profile.",
        });
      });
  }, [reset, setError]);

  useEffect(() => load(), [load]);

  async function onSubmit(values: ProfileValues) {
    try {
      await patientService.updateMyProfile({
        fullName: values.fullName,
        email: values.email,
        phone: values.phone || undefined,
        dateOfBirth: values.dateOfBirth || undefined,
        sex: values.sex as Sex | undefined,
        bloodGroup: values.bloodGroup || undefined,
        city: values.city || undefined,
        state: values.state || undefined,
        emergencyContactName: values.emergencyContactName || undefined,
        emergencyContactPhone: values.emergencyContactPhone || undefined,
        healthContext: values.healthContext || undefined,
        knownConditions: toList(values.knownConditions),
        currentMedications: toList(values.currentMedications),
        allergies: toList(values.allergies),
      });
      toast.success("Profile saved", "Your changes have been stored.");
    } catch (error) {
      toast.error(
        "Could not save your profile",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  }

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="My profile"
        description="Keeping this up to date helps the safety rules judge how urgently symptoms should be reviewed."
      />

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
        {errors.root && (
          <Alert tone="danger" title="Profile could not be loaded">
            {errors.root.message}
          </Alert>
        )}

        <Card>
          <CardHeader
            title="Personal details"
            icon={<UserRound className="h-5 w-5" aria-hidden="true" />}
          />
          <CardBody className="grid gap-5 sm:grid-cols-2">
            <FormField label="Full name" htmlFor="fullName" required error={errors.fullName?.message}>
              <Input id="fullName" hasError={!!errors.fullName} {...register("fullName")} />
            </FormField>

            <FormField label="Email address" htmlFor="email" required error={errors.email?.message}>
              <Input id="email" type="email" hasError={!!errors.email} {...register("email")} />
            </FormField>

            <FormField label="Mobile number" htmlFor="phone" error={errors.phone?.message}>
              <Input id="phone" type="tel" hasError={!!errors.phone} {...register("phone")} />
            </FormField>

            <FormField label="Date of birth" htmlFor="dateOfBirth" error={errors.dateOfBirth?.message}>
              <Input id="dateOfBirth" type="date" hasError={!!errors.dateOfBirth} {...register("dateOfBirth")} />
            </FormField>

            <FormField label="Sex" htmlFor="sex" hint="Used for reference ranges on some tests.">
              <Controller
                control={control}
                name="sex"
                render={({ field }) => (
                  <Select
                    id="sex"
                    value={field.value ?? ""}
                    onChange={field.onChange}
                  >
                    <option value="">Prefer not to say</option>
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                    <option value="other">Other</option>
                  </Select>
                )}
              />
            </FormField>

            <FormField label="Blood group" htmlFor="bloodGroup" error={errors.bloodGroup?.message}>
              <Input id="bloodGroup" placeholder="e.g. B+" hasError={!!errors.bloodGroup} {...register("bloodGroup")} />
            </FormField>

            <FormField label="City" htmlFor="city" error={errors.city?.message}>
              <Input id="city" hasError={!!errors.city} {...register("city")} />
            </FormField>

            <FormField label="State" htmlFor="state" error={errors.state?.message}>
              <Input id="state" hasError={!!errors.state} {...register("state")} />
            </FormField>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Emergency contact"
            description="Someone we can reach if you are unable to respond during an appointment."
          />
          <CardBody className="grid gap-5 sm:grid-cols-2">
            <FormField
              label="Contact name"
              htmlFor="emergencyContactName"
              error={errors.emergencyContactName?.message}
            >
              <Input
                id="emergencyContactName"
                hasError={!!errors.emergencyContactName}
                {...register("emergencyContactName")}
              />
            </FormField>

            <FormField
              label="Contact number"
              htmlFor="emergencyContactPhone"
              error={errors.emergencyContactPhone?.message}
            >
              <Input
                id="emergencyContactPhone"
                type="tel"
                hasError={!!errors.emergencyContactPhone}
                {...register("emergencyContactPhone")}
              />
            </FormField>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Health information"
            description="Optional, but it makes assessment guidance more relevant to you."
          />
          <CardBody className="space-y-5">
            <FormField
              label="Known conditions"
              htmlFor="knownConditions"
              hint="Separate multiple entries with commas."
              error={errors.knownConditions?.message}
            >
              <Input
                id="knownConditions"
                placeholder="e.g. Asthma, Hypertension"
                hasError={!!errors.knownConditions}
                {...register("knownConditions")}
              />
            </FormField>

            <FormField
              label="Current medications"
              htmlFor="currentMedications"
              hint="Separate multiple entries with commas."
              error={errors.currentMedications?.message}
            >
              <Input
                id="currentMedications"
                placeholder="e.g. Inhaler (salbutamol)"
                hasError={!!errors.currentMedications}
                {...register("currentMedications")}
              />
            </FormField>

            <FormField
              label="Allergies"
              htmlFor="allergies"
              hint="Separate multiple entries with commas."
              error={errors.allergies?.message}
            >
              <Input
                id="allergies"
                placeholder="e.g. Dust, Penicillin"
                hasError={!!errors.allergies}
                {...register("allergies")}
              />
            </FormField>

            <FormField
              label="Anything else a clinician should know"
              htmlFor="healthContext"
              error={errors.healthContext?.message}
            >
              <Textarea
                id="healthContext"
                rows={4}
                hasError={!!errors.healthContext}
                placeholder="Family history, previous surgeries, or anything else relevant."
                {...register("healthContext")}
              />
            </FormField>
          </CardBody>
        </Card>

        <div className="flex flex-col items-start gap-4 rounded-xl border border-navy-200 bg-surface-subtle p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2 text-sm leading-relaxed text-navy-600">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-navy-500" aria-hidden="true" />
            Health information you enter here is visible only to you and to professionals you
            explicitly authorise. It is never shown in public notifications or dashboard previews.
          </p>
          <Button
            type="submit"
            loading={isSubmitting}
            disabled={!isDirty}
            iconLeft={<Save className="h-4 w-4" aria-hidden="true" />}
          >
            Save changes
          </Button>
        </div>

        {!isDirty && (
          <p className="flex items-center gap-1.5 text-xs text-navy-500">
            <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
            No changes to save yet.
          </p>
        )}
      </form>
    </div>
  );
}
