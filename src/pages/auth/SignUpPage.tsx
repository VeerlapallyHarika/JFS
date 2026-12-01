import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, Lock, Mail, Phone, UserRound } from "lucide-react";
import {
  Alert,
  Button,
  Card,
  CardBody,
  CardHeader,
  Checkbox,
  FormField,
  Input,
} from "@/components/ui";
import { Logo } from "@/components/common/Logo";
import { useAuth } from "@/context/AuthContext";

const signUpSchema = z
  .object({
    fullName: z.string().min(2, "Enter your full name."),
    email: z
      .string()
      .min(1, "Enter your email address.")
      .email("That does not look like a valid email address."),
    phone: z
      .string()
      .optional()
      .refine((value) => !value || /^[+\d][\d\s-]{7,}$/.test(value), {
        message: "Enter a phone number we can reach you on.",
      }),
    password: z
      .string()
      .min(10, "Use at least 10 characters.")
      .regex(/[A-Za-z]/, "Include at least one letter.")
      .regex(/\d/, "Include at least one number."),
    confirmPassword: z.string().min(1, "Confirm your password."),
    acceptTerms: z.boolean().refine((value) => value === true, {
      message: "You need to accept the terms to continue.",
    }),
    acknowledgeNotADiagnosis: z.boolean().refine((value) => value === true, {
      message: "Please confirm you understand this is not a diagnostic service.",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "The passwords do not match.",
    path: ["confirmPassword"],
  });

type SignUpValues = z.infer<typeof signUpSchema>;

export function SignUpPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      password: "",
      confirmPassword: "",
      acceptTerms: false,
      acknowledgeNotADiagnosis: false,
    },
  });

  async function onSubmit(values: SignUpValues) {
    try {
      await registerUser({
        fullName: values.fullName,
        email: values.email,
        phone: values.phone,
        password: values.password,
        acceptTerms: values.acceptTerms,
        acknowledgeNotADiagnosis: values.acknowledgeNotADiagnosis,
      });
      navigate("/patient", { replace: true });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "We could not create your account. Please try again.";
      setError("root", { message });
    }
  }

  return (
    <div className="container-page grid min-h-[calc(100vh-4rem)] items-center gap-10 py-12 lg:grid-cols-2">
      <div className="hidden lg:block">
        <Logo />
        <h1 className="mt-8 text-3xl font-bold tracking-tight text-navy-900">
          Create your MediBridge AI account
        </h1>
        <p className="mt-4 max-w-md leading-relaxed text-navy-600">
          A single place to understand your health information, keep your reports organised, and
          manage care across Hyderabad — with consent controls you can change at any time.
        </p>

        <div className="mt-8 space-y-4">
          {[
            {
              title: "You stay in control",
              body: "Reports are shared with a provider only when you grant an active consent.",
            },
            {
              title: "Nothing is overstated",
              body: "Recommendations explain their factors and uncertainties, and never claim a diagnosis.",
            },
            {
              title: "Emergencies come first",
              body: "Warning signs are checked before any other step, so urgent situations are never delayed.",
            },
          ].map((item) => (
            <div key={item.title} className="rounded-xl border border-navy-100 bg-white p-4">
              <p className="text-sm font-semibold text-navy-900">{item.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-navy-600">{item.body}</p>
            </div>
          ))}
        </div>
      </div>

      <Card className="mx-auto w-full max-w-md">
        <CardHeader
          title="Create your account"
          description="Accounts created here are patient accounts."
        />
        <CardBody>
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
            {errors.root && (
              <Alert tone="danger" title="Registration failed">
                {errors.root.message}
              </Alert>
            )}

            <FormField label="Full name" htmlFor="fullName" required error={errors.fullName?.message}>
              <Input
                id="fullName"
                autoComplete="name"
                placeholder="Your full name"
                hasError={!!errors.fullName}
                iconLeft={<UserRound className="h-4 w-4" aria-hidden="true" />}
                {...register("fullName")}
              />
            </FormField>

            <FormField label="Email address" htmlFor="email" required error={errors.email?.message}>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                hasError={!!errors.email}
                iconLeft={<Mail className="h-4 w-4" aria-hidden="true" />}
                {...register("email")}
              />
            </FormField>

            <FormField
              label="Mobile number"
              htmlFor="phone"
              hint="Used only for appointment reminders if you enable them."
              error={errors.phone?.message}
            >
              <Input
                id="phone"
                type="tel"
                autoComplete="tel"
                placeholder="+91 98490 00000"
                hasError={!!errors.phone}
                iconLeft={<Phone className="h-4 w-4" aria-hidden="true" />}
                {...register("phone")}
              />
            </FormField>

            <FormField
              label="Password"
              htmlFor="password"
              required
              hint="At least 10 characters, including a letter and a number."
              error={errors.password?.message}
            >
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  hasError={!!errors.password}
                  iconLeft={<Lock className="h-4 w-4" aria-hidden="true" />}
                  {...register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((show) => !show)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-navy-400 hover:text-navy-700"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </FormField>

            <FormField
              label="Confirm password"
              htmlFor="confirmPassword"
              required
              error={errors.confirmPassword?.message}
            >
              <Input
                id="confirmPassword"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                hasError={!!errors.confirmPassword}
                iconLeft={<Lock className="h-4 w-4" aria-hidden="true" />}
                {...register("confirmPassword")}
              />
            </FormField>

            <div className="space-y-3">
              <Checkbox
                label="I accept the terms of use and privacy notice"
                hasError={!!errors.acceptTerms}
                {...register("acceptTerms")}
              />
              {errors.acceptTerms && (
                <p role="alert" className="text-sm font-medium text-red-700">
                  {errors.acceptTerms.message}
                </p>
              )}

              <Checkbox
                label="I understand MediBridge AI provides health information, not a diagnosis"
                description="It does not replace a qualified healthcare professional, and it cannot assess emergencies."
                hasError={!!errors.acknowledgeNotADiagnosis}
                {...register("acknowledgeNotADiagnosis")}
              />
              {errors.acknowledgeNotADiagnosis && (
                <p role="alert" className="text-sm font-medium text-red-700">
                  {errors.acknowledgeNotADiagnosis.message}
                </p>
              )}
            </div>

            <Button type="submit" fullWidth size="lg" loading={isSubmitting} loadingText="Creating account…">
              Create account
            </Button>

            <p className="text-center text-sm text-navy-600">
              Already have an account?{" "}
              <Link to="/signin" className="font-semibold text-brand-700 hover:underline">
                Sign in
              </Link>
            </p>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
