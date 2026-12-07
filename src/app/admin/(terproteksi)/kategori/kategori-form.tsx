"use client";

import { useActionState } from "react";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { Alert } from "@/components/ui/alert";
import type { ActionState } from "@/lib/action-state";

const initial: ActionState = {};

export function KategoriForm({
  action,
  defaultNama = "",
  submitLabel,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  defaultNama?: string;
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, initial);
  return (
    <form action={formAction} noValidate className="space-y-4">
      {state.message ? <Alert variant={state.ok ? "success" : "error"}>{state.message}</Alert> : null}
      <Field
        name="nama"
        label="Nama kategori"
        maxLength={60}
        required
        // key memaksa input diisi ulang (React 19 mereset form setelah action)
        key={state.values?.nama ?? (state.ok ? "ok" : "init")}
        defaultValue={state.ok ? "" : (state.values?.nama ?? defaultNama)}
        error={state.fieldErrors?.nama?.[0]}
      />
      <SubmitButton>{submitLabel}</SubmitButton>
    </form>
  );
}
