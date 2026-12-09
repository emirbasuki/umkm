import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { getAdmin } from "@/lib/auth-guard";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Masuk Admin" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ info?: string | string[] }>;
}) {
  if (await getAdmin()) redirect("/admin");
  const { info } = await searchParams;

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4 py-8">
      <h1 className="mb-6 text-2xl font-semibold text-gray-900">Masuk Admin</h1>
      {info === "kredensial-diubah" ? (
        <div className="mb-4">
          <Alert variant="success">Kredensial diubah. Silakan masuk dengan data yang baru.</Alert>
        </div>
      ) : null}
      <LoginForm />
    </main>
  );
}
