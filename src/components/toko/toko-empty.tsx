export function TokoEmpty({
  title,
  children,
}: {
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="rounded-[22px] border border-dashed border-batas-input bg-permukaan px-6 py-10 text-center">
      <p className="font-judul text-2xl font-bold text-teks">{title}</p>
      {children ? <div className="mt-3 text-teks-sekunder">{children}</div> : null}
    </div>
  );
}

export const tautanTombol =
  "inline-flex min-h-11 items-center rounded-full bg-teks px-5 font-semibold text-permukaan transition-colors hover:bg-teks-hover";
