import React from 'react';
import { FotoGaleri, judulProyek, rasioFoto } from '@/lib/cms/galeri';

interface MozaikFotoProps {
  items: FotoGaleri[];
  /** Kalau diisi, tiap foto jadi tautan ke alamat ini. */
  hrefDi?: (item: FotoGaleri) => string;
  /** Kalau tidak ada hrefDi, tiap foto jadi tombol yang memanggil ini dengan nomor urutnya. */
  onPilih?: (indeks: number) => void;
}

const kelasKotak =
  'block w-full overflow-hidden rounded-xl bg-kertas-dalam focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy focus-visible:ring-offset-2 focus-visible:ring-offset-kertas';

/**
 * Mozaik foto: kolom bertingkat, tiap foto dengan rasio aslinya (dibatasi, lihat rasioFoto).
 * Kotaknya dipesan dari ukuran foto yang tersimpan, jadi halaman tidak melompat waktu foto
 * selesai dimuat. Sengaja tanpa teks di atas foto: yang dilihat orang cuma hasil kerjanya.
 */
export function MozaikFoto({ items, hrefDi, onPilih }: MozaikFotoProps) {
  return (
    <ul className="columns-2 lg:columns-3 gap-3 sm:gap-4">
      {items.map((item, i) => {
        const nama = judulProyek(item.proyek);
        const gambar = (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.foto.url}
            alt={item.foto.keterangan || nama}
            loading="lazy"
            style={{ aspectRatio: String(rasioFoto(item.foto)) }}
            className="block w-full h-auto object-cover"
          />
        );
        return (
          <li key={`${item.proyek.id}-${item.indeks}`} className="mb-3 sm:mb-4 break-inside-avoid">
            {hrefDi ? (
              <a href={hrefDi(item)} aria-label={`Lihat proyek: ${nama}`} className={kelasKotak}>
                {gambar}
              </a>
            ) : (
              <button
                type="button"
                data-mozaik={i}
                onClick={() => onPilih?.(i)}
                aria-label={`Perbesar foto: ${nama}`}
                className={`${kelasKotak} cursor-zoom-in`}
              >
                {gambar}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
