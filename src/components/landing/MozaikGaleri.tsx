'use client';

import React, { useMemo, useState } from 'react';
import { ProyekGaleriSchema } from '@/types/domain';
import { daftarJenis, namaJenis, ringkasProyek, semuaFoto } from '@/lib/cms/galeri';
import { MozaikFoto } from './MozaikFoto';
import { FotoBesar } from './FotoBesar';
import { DataKontakGaleri, TombolWaProyek } from './KartuProyek';

const SEMUA = 'Semua';

/**
 * Halaman /galeri: semua foto sebagai mozaik, bisa disaring per jenis pekerjaan. Foto diketuk
 * jadi layar penuh yang bisa digeser; dari situ pelanggan bisa langsung tanya lewat WhatsApp
 * soal proyek foto itu, atau buka halaman proyeknya.
 */
export function MozaikGaleri({ proyek, kontak }: { proyek: ProyekGaleriSchema[]; kontak: DataKontakGaleri }) {
  const [jenisAktif, setJenisAktif] = useState(SEMUA);
  const [besar, setBesar] = useState<number | null>(null);

  const semua = useMemo(() => semuaFoto(proyek), [proyek]);
  const jenis = useMemo(() => daftarJenis(proyek), [proyek]);
  const terlihat = useMemo(
    () => (jenisAktif === SEMUA ? semua : semua.filter((x) => namaJenis(x.proyek) === jenisAktif)),
    [semua, jenisAktif]
  );

  // Foto buat layar penuh. Keterangannya jadi teks di bawah foto: keterangan foto kalau ada,
  // lalu jenis dan ringkasan proyeknya.
  const fotoBesar = useMemo(
    () =>
      terlihat.map((x) => {
        const proyekIni = [x.proyek.judul.trim(), ringkasProyek(x.proyek)].filter(Boolean).join(' · ');
        return { ...x.foto, keterangan: [x.foto.keterangan?.trim(), proyekIni].filter(Boolean).join(' · ') };
      }),
    [terlihat]
  );

  const tutup = (terakhir: number) => {
    setBesar(null);
    // Fokus kembali ke foto yang terakhir dilihat, supaya pengguna keyboard tidak mulai dari atas lagi.
    requestAnimationFrame(() => {
      document.querySelector<HTMLElement>(`[data-mozaik="${terakhir}"]`)?.focus({ preventScroll: true });
    });
  };

  return (
    <div className="space-y-6">
      {jenis.length > 1 && (
        <div role="group" aria-label="Saring menurut jenis pekerjaan" className="flex flex-wrap gap-2">
          {[{ nama: SEMUA }, ...jenis].map((j) => {
            const aktif = j.nama === jenisAktif;
            return (
              <button
                key={j.nama}
                type="button"
                aria-pressed={aktif}
                onClick={() => setJenisAktif(j.nama)}
                className={`px-4 min-h-[44px] flex items-center rounded-full border text-sm font-semibold transition-colors ${
                  aktif
                    ? 'bg-navy border-navy text-white'
                    : 'bg-white border-kertas-garis text-tinta hover:border-navy-muda'
                }`}
              >
                {j.nama}
              </button>
            );
          })}
        </div>
      )}

      <MozaikFoto items={terlihat} onPilih={setBesar} />

      {besar !== null && terlihat[besar] && (
        <FotoBesar
          fotos={fotoBesar}
          judul={kontak.namaUsaha}
          mulai={besar}
          onTutup={tutup}
          renderBawah={(i) => {
            const x = terlihat[i];
            if (!x) return null;
            return (
              <div className="flex flex-col sm:flex-row gap-2 sm:justify-center">
                <TombolWaProyek proyek={x.proyek} kontak={kontak} sumber="galeri" className="sm:min-w-[260px]">
                  Tanya lewat WhatsApp
                </TombolWaProyek>
                <a
                  href={`/galeri/${x.proyek.id}`}
                  className="inline-flex items-center justify-center min-h-[48px] px-5 rounded-xl border border-white/40 text-white font-semibold hover:bg-white/10"
                >
                  Lihat proyeknya
                </a>
              </div>
            );
          }}
        />
      )}
    </div>
  );
}
