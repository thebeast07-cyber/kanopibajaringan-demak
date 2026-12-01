import React from 'react';
import { ProyekGaleriSchema } from '@/types/domain';
import { ringkasProyek } from '@/lib/cms/galeri';

const JUMLAH_TAMPIL = 3;

/**
 * Tiga proyek terbaru di halaman depan, supaya orang lihat hasil kerjanya sebelum diajak
 * hitung harga. Sengaja tanpa tombol WhatsApp di tiap kartu: tombolnya cukup di hero dan
 * ajakan paling bawah, kartu lengkapnya ada di /galeri. Daftar masuk sudah urut terbaru
 * (lihat proyekTampil), dan bagian ini tidak dirender kalau galeri kosong.
 */
export function PratinjauGaleri({ proyek }: { proyek: ProyekGaleriSchema[] }) {
  const tampil = proyek.slice(0, JUMLAH_TAMPIL);
  if (tampil.length === 0) return null;

  return (
    <section id="hasil-pasang" className="py-16 sm:py-20 bg-kertas-dalam text-tinta border-b border-kertas-garis">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="max-w-2xl space-y-3">
          <h2 className="font-heading text-3xl sm:text-4xl font-bold text-navy tracking-tight">
            Yang sudah kami pasang
          </h2>
          <p className="text-tinta-lembut leading-relaxed">Semua foto asli dari lokasi.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {tampil.map((p) => {
            const href = `/galeri/${p.id}`;
            const ringkas = ringkasProyek(p);
            return (
              <article key={p.id} className="bg-white border border-kertas-garis rounded-2xl overflow-hidden">
                {/* Foto dan judul menuju halaman yang sama, jadi foto dilewati keyboard dan pembaca layar. */}
                <a href={href} tabIndex={-1} aria-hidden="true" className="block aspect-[4/3] bg-kertas-dalam">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.fotos[0].url} alt="" loading="lazy" className="w-full h-full object-cover" />
                </a>
                <div className="p-5 space-y-1">
                  <h3 className="font-heading text-lg font-bold text-navy leading-snug">
                    <a href={href} className="hover:underline underline-offset-4">
                      {p.judul}
                    </a>
                  </h3>
                  {ringkas && <p className="text-sm text-tinta-lembut">{ringkas}</p>}
                </div>
              </article>
            );
          })}
        </div>

        <a
          href="/galeri"
          className="inline-flex items-center justify-center min-h-[48px] px-6 border border-navy bg-white hover:bg-kertas text-navy font-semibold rounded-xl transition-colors"
        >
          Lihat semua proyek
        </a>
      </div>
    </section>
  );
}
