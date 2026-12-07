"use client";

import { useActionState } from "react";
import { loginAction } from "./actions";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { Alert } from "@/components/ui/alert";
import type { ActionState } from "@/lib/action-state";

const initial: ActionState = {};

export function LoginForm() {
  const [state, action] = useActionState(loginAction, initial);
  return (
    <form action={action} noValidate className="space-y-4">
      {state.message ? <Alert>{state.message}</Alert> : null}
      <Field
        name="email"
        label="Email"
        type="email"
        autoComplete="username"
        defaultValue={state.values?.email ?? ""}
        error={state.fieldErrors?.email?.[0]}
        required
      />
      <Field
        name="password"
        label="Password"
        type="password"
        autoComplete="current-password"
        error={state.fieldErrors?.password?.[0]}
        required
      />
      <SubmitButton className="w-full">Masuk</SubmitButton>
    </form>
  );
}
