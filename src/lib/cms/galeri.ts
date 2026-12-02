import { FotoLayananSchema, ProyekGaleriSchema } from '../../types/domain';

// Galeri = foto hasil pemasangan asli. Sengaja tanpa harga: tiap proyek beda ukuran, bahan, dan
// medan, jadi harga ditanyakan lewat WhatsApp, bukan ditebak dari foto.

const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

/** "2026-05" → "Mei 2026". Null kalau kosong atau formatnya salah. */
export function teksDipasang(dipasang?: string): string | null {
  const cocok = /^(\d{4})-(\d{2})$/.exec(dipasang ?? '');
  if (!cocok) return null;
  const bulan = Number(cocok[2]);
  if (bulan < 1 || bulan > 12) return null;
  return `${BULAN[bulan - 1]} ${cocok[1]}`;
}

/**
 * Jenis pekerjaan yang dipilih dari daftar waktu menambah proyek. Isinya dipakai sebagai nama
 * proyek (judul), jadi pemilik tidak perlu mengetik nama. Yang tidak ada di daftar ditulis sendiri.
 */
export const JENIS_PROYEK = ['Kanopi', 'Pagar', 'Tralis', 'Railing', 'Mezanine', 'Booth container'] as const;

export function jenisDariDaftar(judul: string): boolean {
  return (JENIS_PROYEK as readonly string[]).includes(judul.trim());
}

// Foto ditampilkan dengan rasio aslinya, tapi dibatasi: foto yang sangat tinggi atau sangat lebar
// tidak boleh mendominasi, dan sisanya dipotong tipis di tengah (object-cover).
const RASIO_MIN = 2 / 3;
const RASIO_MAKS = 16 / 9;
const RASIO_BAWAAN = 4 / 3;

/** Lebar dibagi tinggi untuk kotak foto. Foto lama tanpa ukuran memakai 4:3. */
export function rasioFoto(f: Pick<FotoLayananSchema, 'w' | 'h'>): number {
  if (!f.w || !f.h || f.w <= 0 || f.h <= 0) return RASIO_BAWAAN;
  return Math.min(RASIO_MAKS, Math.max(RASIO_MIN, f.w / f.h));
}

/** Satu foto beserta proyek asalnya, buat mozaik galeri. */
export interface FotoGaleri {
  proyek: ProyekGaleriSchema;
  /** Urutan foto di dalam proyeknya. */
  indeks: number;
  foto: FotoLayananSchema;
}

export function semuaFoto(proyek: ProyekGaleriSchema[]): FotoGaleri[] {
  return proyek.flatMap((p) => p.fotos.map((foto, indeks) => ({ proyek: p, indeks, foto })));
}

/**
 * Foto buat pratinjau di halaman depan: foto pertama tiap proyek dulu, lalu foto kedua tiap proyek,
 * dan seterusnya sampai jumlahnya penuh. Jadi satu proyek berfoto banyak tidak memenuhi pratinjau.
 */
export function fotoPilihan(proyek: ProyekGaleriSchema[], jumlah: number): FotoGaleri[] {
  const hasil: FotoGaleri[] = [];
  const terpanjang = Math.max(0, ...proyek.map((p) => p.fotos.length));
  for (let i = 0; i < terpanjang && hasil.length < jumlah; i++) {
    for (const p of proyek) {
      if (hasil.length >= jumlah) break;
      if (p.fotos[i]) hasil.push({ proyek: p, indeks: i, foto: p.fotos[i] });
    }
  }
  return hasil;
}

export const JENIS_KOSONG = 'Lainnya';

/** Nama jenis buat penyaring galeri. Proyek lama tanpa nama masuk "Lainnya". */
export function namaJenis(p: Pick<ProyekGaleriSchema, 'judul'>): string {
  return p.judul.trim() || JENIS_KOSONG;
}

/** Jenis yang ada di galeri, yang fotonya paling banyak duluan. */
export function daftarJenis(proyek: ProyekGaleriSchema[]): { nama: string; jumlah: number }[] {
  const hitung = new Map<string, number>();
  for (const p of proyek) hitung.set(namaJenis(p), (hitung.get(namaJenis(p)) ?? 0) + p.fotos.length);
  return Array.from(hitung, ([nama, jumlah]) => ({ nama, jumlah })).sort(
    (a, b) => b.jumlah - a.jumlah || a.nama.localeCompare(b.nama, 'id')
  );
}

/** "Sayung, Demak · Mei 2026", bagian yang kosong dilewati. */
export function ringkasProyek(p: Pick<ProyekGaleriSchema, 'lokasi' | 'dipasang'>): string {
  return [p.lokasi.trim(), teksDipasang(p.dipasang)].filter(Boolean).join(' · ');
}

/** Judul halaman dan preview link: "Kanopi Alderon di Sayung, Demak". */
export function judulProyek(p: Pick<ProyekGaleriSchema, 'judul' | 'lokasi'>): string {
  return p.lokasi.trim() ? `${p.judul.trim()} di ${p.lokasi.trim()}` : p.judul.trim();
}

/** Yang tampil ke pelanggan: dinyalakan pemilik dan punya foto. Terbaru dipasang duluan. */
export function proyekTampil(galeri: ProyekGaleriSchema[] | undefined): ProyekGaleriSchema[] {
  return (galeri ?? [])
    .filter((p) => p.tampil && p.fotos.length > 0)
    .sort((a, b) => (b.dipasang ?? '').localeCompare(a.dipasang ?? '') || b.dibuat.localeCompare(a.dibuat));
}

/** Pesan WhatsApp dari galeri. Link halaman proyek ikut, supaya fotonya muncul sebagai preview. */
export function pesanWaGaleri(namaUsaha: string, p: Pick<ProyekGaleriSchema, 'judul' | 'lokasi'>, url: string): string {
  return `Halo ${namaUsaha}, saya lihat foto ${judulProyek(p)} dari galeri website. Saya mau yang seperti ini, bisa dibantu?\n\n${url}`;
}

export interface IsianProyek {
  judul: string;
  serviceId: string;
  lokasi: string;
  dipasang: string;
  ukuran: string;
  keterangan: string;
  fotos: FotoLayananSchema[];
  tampil: boolean;
}

export type KesalahanProyek = Partial<Record<'judul' | 'fotos' | 'dipasang', string>>;

export function proyekBaru(sekarang = new Date()): ProyekGaleriSchema {
  return {
    id: `gal-${sekarang.getTime().toString(36)}`,
    // Sudah terisi supaya pemilik cukup unggah foto. Tinggal diganti kalau jenisnya lain.
    judul: JENIS_PROYEK[0],
    lokasi: '',
    fotos: [],
    tampil: true,
    dibuat: sekarang.toISOString(),
  };
}

export function isianDariProyek(p: ProyekGaleriSchema): IsianProyek {
  return {
    judul: p.judul,
    serviceId: p.serviceId ?? '',
    lokasi: p.lokasi,
    dipasang: p.dipasang ?? '',
    ukuran: p.ukuran ?? '',
    keterangan: p.keterangan ?? '',
    fotos: p.fotos.map((f) => ({ ...f })),
    tampil: p.tampil,
  };
}

export function periksaProyek(i: IsianProyek): KesalahanProyek {
  const salah: KesalahanProyek = {};
  if (i.fotos.length === 0) salah.fotos = 'Unggah minimal satu foto. Galeri isinya foto.';
  if (!i.judul.trim()) salah.judul = 'Pilih jenis pekerjaannya, atau tulis sendiri kalau tidak ada di daftar.';
  if (i.dipasang && !teksDipasang(i.dipasang)) salah.dipasang = 'Pilih bulan dan tahun pemasangan, atau kosongkan.';
  return salah;
}

export function terapkanProyek(p: ProyekGaleriSchema, i: IsianProyek): ProyekGaleriSchema {
  const opsional = (v: string) => (v.trim() ? v.trim() : undefined);
  return {
    id: p.id,
    judul: i.judul.trim(),
    serviceId: opsional(i.serviceId),
    lokasi: i.lokasi.trim(),
    dipasang: opsional(i.dipasang),
    ukuran: opsional(i.ukuran),
    keterangan: opsional(i.keterangan),
    fotos: i.fotos.map((f) => ({
      url: f.url,
      ...(f.og ? { og: f.og } : {}),
      ...(f.w && f.h ? { w: f.w, h: f.h } : {}),
      ...(f.keterangan?.trim() ? { keterangan: f.keterangan.trim() } : {}),
    })),
    tampil: i.tampil,
    dibuat: p.dibuat,
  };
}
