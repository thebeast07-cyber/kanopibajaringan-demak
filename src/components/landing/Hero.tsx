import React from 'react';
import { BusinessConfigSchema, CompleteDataset } from '@/types/domain';
import { calculateEstimate, getTarifBorongan } from '@/lib/estimator/pricingEngine';
import { formatRupiah, sapaanUmum, waTanyaUrl } from '@/lib/whatsapp';
import { catatKlikWa } from '@/lib/jejak';
import { angkaId } from '@/lib/estimator/ukuran';
import { proyekTampil } from '@/lib/cms/galeri';

interface HeroProps {
  config: BusinessConfigSchema;
  dataset: CompleteDataset;
}

export function Hero({ config, dataset }: HeroProps) {
  const waHref = waTanyaUrl(config.frontlineContact.whatsappNumber, sapaanUmum(config.businessName));

  // Contoh dihitung dari data yang sama dengan kalkulator, bukan angka yang diketik
  // tangan. Dulu di sini tertulis Rp 17.400.000 yang sudah basi tiga model harga lalu.
  // Layanan tanpa harga dilewati, biar contohnya tidak pernah jadi Rp 0.
  const contohLayanan = dataset.services.find(
    (s) => s.status === 'active' && s.measurementType === 'm2' && getTarifBorongan(s) !== null
  );
  const adaHarga = dataset.services.some((s) => s.status === 'active' && getTarifBorongan(s) !== null);
  const adaGaleri = proyekTampil(dataset.galeri).length > 0;
  const contoh = contohLayanan
    ? calculateEstimate({ serviceId: contohLayanan.id, length: 5, width: 4 }, dataset).snapshot
    : null;

  return (
    <section className="bg-kertas text-tinta border-b border-kertas-garis py-14 sm:py-20 lg:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            {/* Judul ini perkenalan: orang yang baru datang perlu tahu dulu 3 Putra mengerjakan
                apa, baru ditawari kalkulator. Kalkulatornya sendiri ada di halaman /estimator. */}
            <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-bold text-navy tracking-tight leading-[1.15] text-balance">
              <span className="block">Kanopi, pagar, sampai booth container.</span>
              <span className="block">Mau bentuk seperti apa, kami siap kerjakan.</span>
            </h1>

            <div className="space-y-3 text-lg text-tinta-lembut leading-relaxed max-w-xl">
              <p>
                {config.businessName} spesialis kanopi di Demak. Pagar, tralis, mezanine, dan booth container juga kami
                kerjakan. Model dan ukurannya mengikuti keinginan, disesuaikan dengan lokasi. Sudah banyak yang kami
                pasang.
                {adaGaleri && (
                  <>
                    {' '}
                    <a
                      href="/galeri"
                      className="text-navy font-semibold underline underline-offset-4 decoration-navy-muda hover:decoration-2"
                    >
                      Lihat hasilnya di galeri.
                    </a>
                  </>
                )}
              </p>
              <p>
                {adaHarga
                  ? 'Harga layanan standar bisa dicek langsung di kalkulator. Pekerjaan custom, harganya kami kasih setelah survei.'
                  : 'Masukkan ukurannya, lalu kirim lewat WhatsApp. Kami hitungkan harganya dan atur jadwal survei.'}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <a
                href="/estimator"
                className="flex items-center justify-center min-h-[52px] px-7 bg-navy hover:bg-navy-muda text-white font-semibold rounded-xl transition-colors"
              >
                {adaHarga ? 'Cek harga' : 'Masukkan ukuran'}
              </a>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => catatKlikWa('hero')}
                className="flex items-center justify-center min-h-[52px] px-7 border border-kertas-garis bg-white hover:bg-kertas-dalam text-navy font-semibold rounded-xl transition-colors"
              >
                Tanya dulu lewat WhatsApp
              </a>
            </div>

            <p className="text-sm text-tinta-lembut pt-2 border-t border-kertas-garis">
              Survei lokasi gratis di {config.serviceAreas.slice(0, 3).join(', ')}, dan sekitarnya. Boleh batal tanpa
              biaya kalau harga setelah survei tidak cocok.
            </p>
          </div>

          {/* Motif identitas: angkanya yang jadi bintang, bukan foto stok.
              Foto proyek asli ada di pratinjau galeri tepat di bawah bagian ini. */}
          {contoh && contohLayanan && (
            <div className="lg:col-span-5">
              <div className="bg-white border border-kertas-garis rounded-2xl p-6 sm:p-8 shadow-sm">
                <p className="text-sm text-tinta-lembut">Contoh: {contohLayanan.title}</p>

                <p className="font-heading text-2xl font-semibold text-navy mt-4">
                  5 m × 4 m
                  <span className="text-base font-normal text-tinta-lembut"> ({angkaId(contoh.billableUnits.applied)} m²)</span>
                </p>

                <p className="font-heading text-4xl sm:text-5xl font-bold text-oranye-gelap mt-3">
                  {formatRupiah(contoh.breakdown.total)}
                </p>

                <p className="text-sm text-tinta-lembut mt-3 leading-relaxed">
                  Sudah termasuk bahan dan pasang.
                  {contoh.duration.text && ` Perkiraan pengerjaan ${contoh.duration.text}, dipastikan setelah survei.`}
                </p>

                <a
                  href={`/estimator?layanan=${encodeURIComponent(contohLayanan.id)}`}
                  className="flex items-center justify-center min-h-[48px] mt-6 bg-kertas-dalam hover:bg-kertas-garis text-navy font-semibold rounded-xl transition-colors"
                >
                  Cek harga ukuran lain
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
