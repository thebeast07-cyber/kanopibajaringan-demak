import type { Metadata } from 'next';
import { bacaDatasetTerbit } from '@/lib/server/penyimpanan';
import { alamatResmi } from '@/lib/server/asal';
import { getTarifBorongan } from '@/lib/estimator/pricingEngine';
import { proyekTampil } from '@/lib/cms/galeri';
import { judulEstimator } from '@/lib/seo';
import { sapaanUmum, waTanyaUrl } from '@/lib/whatsapp';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { BarBawah } from '@/components/layout/BarBawah';
import { EstimatorWizard } from '@/components/estimator/EstimatorWizard';
import { CatatKunjungan } from '@/components/landing/CatatKunjungan';

// Sama seperti halaman depan: data dibaca dari Redis (lewat cache), jadi dirender tiap kunjungan.
export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const dataset = await bacaDatasetTerbit();
  const aktif = dataset.services.filter((s) => s.status === 'active');
  const kota = dataset.businessConfig.serviceAreas.join(' dan ');
  const adaHarga = aktif.some((s) => getTarifBorongan(s) !== null);
  const title = judulEstimator(dataset);
  const description = adaHarga
    ? `Cek harga pasang kanopi dan layanan lain di ${kota}. Masukkan ukuran, harganya tampil langsung, lanjut chat WhatsApp untuk jadwal survei gratis.`
    : `Kirim ukuran kanopi dan layanan lain di ${kota} lewat WhatsApp, kami hitungkan harganya. Survei lokasi gratis.`;

  return {
    metadataBase: new URL(alamatResmi()),
    alternates: { canonical: '/estimator' },
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
      locale: 'id_ID',
      siteName: dataset.businessConfig.businessName,
      images: [{ url: '/brand/og-logo.png', width: 1200, height: 630, alt: 'Logo 3 Putra' }],
    },
    twitter: { card: 'summary_large_image', title, description },
  };
}

/**
 * Kalkulator harga di halaman sendiri. Pilihan layanan dari kartu di halaman depan datang lewat
 * ?layanan=<id>; id yang tidak dikenal diabaikan dan kalkulator mulai dari layanan pertama.
 */
export default async function HalamanEstimator({ searchParams }: { searchParams: { layanan?: string | string[] } }) {
  const dataset = await bacaDatasetTerbit();
  const config = dataset.businessConfig;
  const adaGaleri = proyekTampil(dataset.galeri).length > 0;
  const aktif = dataset.services.filter((s) => s.status === 'active');

  const diminta = Array.isArray(searchParams.layanan) ? searchParams.layanan[0] : searchParams.layanan;
  const layananAwal = aktif.find((s) => s.id === diminta)?.id ?? aktif[0]?.id ?? '';

  return (
    <div className="min-h-screen flex flex-col bg-kertas text-tinta">
      <CatatKunjungan />
      <Navbar config={config} adaGaleri={adaGaleri} />
      <main className="flex-1">
        <EstimatorWizard dataset={dataset} initialServiceId={layananAwal} sebagaiHalaman />
      </main>
      <Footer config={config} />
      <BarBawah
        adaGaleri={adaGaleri}
        wa={{ href: waTanyaUrl(config.frontlineContact.whatsappNumber, sapaanUmum(config.businessName)), sumber: 'bar-bawah' }}
      />
    </div>
  );
}
