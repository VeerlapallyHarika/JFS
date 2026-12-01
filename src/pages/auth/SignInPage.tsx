import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";
import { Alert, Button, Card, CardBody, CardHeader, Checkbox, FormField, Input } from "@/components/ui";
import { Logo } from "@/components/common/Logo";
import { useAuth } from "@/context/AuthContext";
import { ROLE_HOME_PATH } from "@/lib/navigation";
import { DEMO_PASSWORD } from "@/services/mock/fixtures/users";

const signInSchema = z.object({
  email: z.string().min(1, "Enter your email address.").email("That does not look like a valid email address."),
  password: z.string().min(1, "Enter your password."),
  remember: z.boolean().optional(),
});

type SignInValues = z.infer<typeof signInSchema>;

export function SignInPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);

  const from = (location.state as { from?: string } | null)?.from;

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "", remember: true },
  });

  const remember = watch("remember");

  async function onSubmit(values: SignInValues) {
    try {
      const user = await login({ email: values.email, password: values.password });
      navigate(from ?? ROLE_HOME_PATH[user.role], { replace: true });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "We could not sign you in. Please try again.";
      setError("root", { message });
    }
  }

  return (
    <div className="container-page grid min-h-[calc(100vh-4rem)] items-center gap-10 py-12 lg:grid-cols-2">
      <div className="hidden lg:block">
        <Logo />
        <h1 className="mt-8 text-3xl font-bold tracking-tight text-navy-900">
          Welcome back
        </h1>
        <p className="mt-4 max-w-md leading-relaxed text-navy-600">
          Sign in to continue your health assessments, review uploaded reports, and manage your
          appointments across Hyderabad.
        </p>

        <ul className="mt-8 space-y-3">
          {[
            "Your assessments, reports and appointments in one place",
            "Consent controls for everything you share with a provider",
            "Notification preferences for reminders and updates",
          ].map((item) => (
            <li key={item} className="flex items-start gap-3 text-sm text-navy-700">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" aria-hidden="true" />
              {item}
            </li>
          ))}
        </ul>

        <div className="mt-8 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-semibold">Demonstration accounts</p>
          <p className="mt-1 leading-relaxed">
            Click any role to populate its credentials ({DEMO_PASSWORD}):
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setValue("email", "asha.reddy@example.com");
                setValue("password", DEMO_PASSWORD);
              }}
              className="rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-left text-xs font-medium text-amber-900 hover:bg-amber-100"
            >
              👤 Patient (Asha)
            </button>
            <button
              type="button"
              onClick={() => {
                setValue("email", "ananya.rao@example.com");
                setValue("password", DEMO_PASSWORD);
              }}
              className="rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-left text-xs font-medium text-amber-900 hover:bg-amber-100"
            >
              🩺 Doctor (Dr. Rao)
            </button>
            <button
              type="button"
              onClick={() => {
                setValue("email", "ramesh.kumar@example.com");
                setValue("password", DEMO_PASSWORD);
              }}
              className="rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-left text-xs font-medium text-amber-900 hover:bg-amber-100"
            >
              🏥 Hospital Admin (Ramesh)
            </button>
            <button
              type="button"
              onClick={() => {
                setValue("email", "priya.nair@example.com");
                setValue("password", DEMO_PASSWORD);
              }}
              className="rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-left text-xs font-medium text-amber-900 hover:bg-amber-100"
            >
              🛡️ Platform Admin (Priya)
            </button>
          </div>
        </div>
      </div>

      <Card className="mx-auto w-full max-w-md">
        <CardHeader title="Sign in to your account" description="Use your email and password to continue." />
        <CardBody>
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
            {errors.root && (
              <Alert tone="danger" title="Sign-in failed">
                {errors.root.message}
              </Alert>
            )}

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

            <FormField label="Password" htmlFor="password" required error={errors.password?.message}>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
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
                  {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                </button>
              </div>
            </FormField>

            <Checkbox
              label="Keep me signed in on this device"
              description="Only use this on a device you control."
              checked={remember}
              onChange={(event) => setValue("remember", event.target.checked)}
            />

            <Button
              type="submit"
              fullWidth
              size="lg"
              loading={isSubmitting}
              loadingText="Signing in…"
            >
              Sign in
            </Button>

            <p className="text-center text-sm text-navy-600">
              New to MediBridge AI?{" "}
              <Link to="/signup" className="font-semibold text-brand-700 hover:underline">
                Create an account
              </Link>
            </p>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
