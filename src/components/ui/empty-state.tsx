export function EmptyState({
  title,
  children,
}: {
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-dashed border-gray-400 p-8 text-center">
      <p className="text-lg font-medium text-gray-900">{title}</p>
      {children ? <div className="mt-2 text-gray-700">{children}</div> : null}
    </div>
  );
}
