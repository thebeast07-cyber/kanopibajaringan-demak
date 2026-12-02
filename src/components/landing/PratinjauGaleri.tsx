import React from 'react';
import { ProyekGaleriSchema } from '@/types/domain';
import { fotoPilihan } from '@/lib/cms/galeri';
import { MozaikFoto } from './MozaikFoto';

const JUMLAH_FOTO = 6;

/**
 * Beberapa foto di halaman depan, supaya orang lihat hasil kerjanya sebelum diajak hitung harga.
 * Bentuknya mozaik yang sama dengan /galeri, tapi diketuk membuka halaman proyeknya. Sengaja tanpa
 * tombol WhatsApp: tombolnya cukup di hero dan ajakan paling bawah. Bagian ini tidak dirender
 * kalau galeri kosong.
 */
export function PratinjauGaleri({ proyek }: { proyek: ProyekGaleriSchema[] }) {
  const items = fotoPilihan(proyek, JUMLAH_FOTO);
  if (items.length === 0) return null;

  return (
    <section id="hasil-pasang" className="py-16 sm:py-20 bg-kertas-dalam text-tinta border-b border-kertas-garis">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="max-w-2xl space-y-3">
          <h2 className="font-heading text-3xl sm:text-4xl font-bold text-navy tracking-tight">
            Yang sudah kami pasang
          </h2>
          <p className="text-tinta-lembut leading-relaxed">Semua foto asli dari lokasi.</p>
        </div>

        <MozaikFoto items={items} hrefDi={(item) => `/galeri/${item.proyek.id}`} />

        <a
          href="/galeri"
          className="inline-flex items-center justify-center min-h-[48px] px-6 border border-navy bg-white hover:bg-kertas text-navy font-semibold rounded-xl transition-colors"
        >
          Lihat semua foto
        </a>
      </div>
    </section>
  );
}
