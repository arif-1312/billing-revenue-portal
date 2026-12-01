"use client";

import * as React from "react";
import { useActionState, useState } from "react";
import { cn } from "@/lib/utils";
import { loginFormUser } from "@/lib/actions/users";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Eye, EyeOff } from "lucide-react";

type LoginActionState = {
  success: boolean;
  message: string;
} | null;

type LoginCompany = { id: string; name: string };

export function LoginForm({
  companyName,
  companies,
  resetNotice = false,
  className,
  ...props
}: React.ComponentProps<"div"> & { companyName?: string; resetNotice?: boolean; companies: LoginCompany[] }) {
  const [data, action, isPending] = useActionState<LoginActionState, FormData>(
    loginFormUser,
    null
  );

  const [validationError, setValidationError] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const error = validationError || (!isPending && data?.success === false ? data.message : "");

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {

    const user = identifier.trim();
    const pass = password.trim();

    if (!user || !pass || !companyId) {
      event.preventDefault();
      setValidationError(!companyId ? "Select your company to continue." : "Username/email and password are required.");
      return;
    }

    setValidationError("");
  };



  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card className="overflow-hidden border-slate-200/80 bg-white/90 p-0 shadow-[0_18px_50px_rgba(15,23,42,0.08)]">
        <CardContent className="p-0 md:grid md:grid-cols-1">
          <form action={action} onSubmit={handleSubmit} className="p-6 md:p-8">
            <FieldGroup className="gap-5">
              <div className="flex flex-col items-center gap-2 text-center">
                <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
                  {companyName || "Billing Software"}
                </h1>
                <p className="text-sm leading-6 text-slate-500">
                  Login to continue securely into your finance workspace.
                </p>
              </div>

              {resetNotice ? (
                <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-center text-sm text-emerald-800">
                  Your password has been reset successfully. Please log in using your new password.
                </p>
              ) : null}

              {error && (
                <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-center text-sm text-red-600">
                  {error}
                </p>
              )}

              <Field>
                <FieldLabel htmlFor="email">Username or Email</FieldLabel>
                <Input
                  id="email"
                  name="email"
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  autoComplete="username"
                  autoCapitalize="none"
                  className="h-11 rounded-xl border-slate-200"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="companyId">Company</FieldLabel>
                <select
                  id="companyId"
                  name="companyId"
                  value={companyId}
                  onChange={(event) => { setCompanyId(event.target.value); setValidationError(""); }}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  <option value="">Select a company</option>
                  {companies.map((company) => (
                    <option key={company.id} value={company.id}>{company.name}</option>
                  ))}
                </select>
              </Field>
              <Field>
                <FieldLabel htmlFor="password">Password</FieldLabel>
                <div className="relative w-full">
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    className="h-11 w-full rounded-xl border-slate-200 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((shown) => !shown)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    // aria-pressed={showPassword}
                    className="absolute inset-y-0 right-0 flex items-center 
                     px-3 text-slate-500"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </Field>
              <Field>
                <div className="flex justify-end">
                  <a href="/forgot-password" className="text-sm font-medium text-[#1d4ed8] hover:text-[#1e40af]">
                    Forgot Password?
                  </a>
                </div>
                <Button
                  type="submit"
                  disabled={isPending}
                  className="h-11 w-full rounded-xl bg-[#1d4ed8] text-white shadow-md transition-colors hover:bg-[#1e40af]"
                >
                  {isPending ? "Signing in…" : "Sign In"}
                </Button>
              </Field>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
