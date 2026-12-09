"use client";

import { useActionState } from "react";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { Alert } from "@/components/ui/alert";
import type { ActionState } from "@/lib/action-state";
import { gantiEmail, gantiPassword } from "./actions";

const initialState: ActionState = {};

export function GantiPasswordForm() {
  const [state, action] = useActionState(gantiPassword, initialState);
  const err = (n: string) => state.fieldErrors?.[n]?.[0];
  return (
    <form action={action} noValidate className="max-w-md space-y-4">
      {state.message ? <Alert variant={state.ok ? "success" : "error"}>{state.message}</Alert> : null}
      <Field
        id="passwordLama"
        name="passwordLama"
        label="Password saat ini"
        type="password"
        autoComplete="current-password"
        required
        error={err("passwordLama")}
      />
      <Field
        id="passwordBaru"
        name="passwordBaru"
        label="Password baru"
        type="password"
        autoComplete="new-password"
        required
        hint="Minimal 8 karakter."
        error={err("passwordBaru")}
      />
      <Field
        id="konfirmasi"
        name="konfirmasi"
        label="Ulangi password baru"
        type="password"
        autoComplete="new-password"
        required
        error={err("konfirmasi")}
      />
      <SubmitButton>Ganti password</SubmitButton>
    </form>
  );
}

export function GantiEmailForm({ emailSaatIni }: { emailSaatIni: string }) {
  const [state, action] = useActionState(gantiEmail, initialState);
  const err = (n: string) => state.fieldErrors?.[n]?.[0];
  return (
    <form action={action} noValidate className="max-w-md space-y-4">
      {state.message ? <Alert variant={state.ok ? "success" : "error"}>{state.message}</Alert> : null}
      <p className="text-sm text-gray-700">
        Email saat ini: <span className="font-medium text-gray-900">{emailSaatIni}</span>
      </p>
      <Field
        id="emailBaru"
        name="email"
        label="Email baru"
        type="email"
        autoComplete="off"
        required
        defaultValue={state.values?.email ?? ""}
        error={err("email")}
      />
      <Field
        id="passwordEmail"
        name="password"
        label="Password saat ini"
        type="password"
        autoComplete="current-password"
        required
        hint="Dibutuhkan untuk memastikan ini memang Anda."
        error={err("password")}
      />
      <SubmitButton>Ganti email</SubmitButton>
    </form>
  );
}
