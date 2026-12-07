export function Alert({
  variant = "error",
  children,
  id,
}: {
  variant?: "error" | "success";
  children: React.ReactNode;
  id?: string;
}) {
  const styles =
    variant === "error"
      ? "border-red-300 bg-red-50 text-red-900"
      : "border-green-300 bg-green-50 text-green-900";
  return (
    <div
      id={id}
      role={variant === "error" ? "alert" : "status"}
      className={`rounded-md border px-3 py-2 text-sm ${styles}`}
    >
      {children}
    </div>
  );
}
