// Ringkasan singkat di keranjang. Rekening/QRIS hanya tampil di halaman status pesanan.
export function InfoBayarAmbil({ alamat, jamAmbil }: { alamat: string | null; jamAmbil: string | null }) {
  return (
    <section
      aria-labelledby="cara-bayar-ambil"
      className="space-y-1 break-words rounded-[20px] border border-kartu bg-permukaan p-4 text-teks"
    >
      <h2 id="cara-bayar-ambil" className="text-[17px] font-bold">
        Cara bayar &amp; pengambilan
      </h2>
      <p>Bayar lewat transfer bank atau QRIS setelah pesanan dibuat. Pesanan diambil sendiri.</p>
      {alamat ? <p className="text-teks-sekunder">Alamat ambil: {alamat}</p> : null}
      {jamAmbil ? <p className="text-teks-sekunder">Jam ambil: {jamAmbil}</p> : null}
    </section>
  );
}
