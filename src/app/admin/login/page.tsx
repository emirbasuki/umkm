import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/auth-guard";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Masuk Admin" };

export default async function LoginPage() {
  if (await getAdmin()) redirect("/admin");

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4 py-8">
      <h1 className="mb-6 text-2xl font-semibold text-gray-900">Masuk Admin</h1>
      <LoginForm />
    </main>
  );
}
