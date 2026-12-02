import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ProyekGaleriSchema } from '../../types/domain';
import {
  JENIS_PROYEK,
  daftarJenis,
  fotoPilihan,
  isianDariProyek,
  jenisDariDaftar,
  judulProyek,
  periksaProyek,
  pesanWaGaleri,
  proyekBaru,
  proyekTampil,
  rasioFoto,
  ringkasProyek,
  semuaFoto,
  teksDipasang,
  terapkanProyek,
} from './galeri';

const foto = { url: 'https://contoh.blob/foto.webp', og: 'https://contoh.blob/og.jpg' };
const proyek = (p: Partial<ProyekGaleriSchema>): ProyekGaleriSchema => ({
  id: 'gal-1',
  judul: 'Kanopi Alderon',
  lokasi: 'Sayung, Demak',
  fotos: [foto],
  tampil: true,
  dibuat: '2026-10-01T00:00:00.000Z',
  ...p,
});

test('bulan pemasangan ditulis dalam bahasa Indonesia', () => {
  assert.equal(teksDipasang('2026-05'), 'Mei 2026');
  assert.equal(teksDipasang('2025-12'), 'Desember 2025');
  assert.equal(teksDipasang(''), null);
  assert.equal(teksDipasang(undefined), null);
  assert.equal(teksDipasang('2026-13'), null);
  assert.equal(teksDipasang('Mei 2026'), null);
});

test('ringkasan dan judul melewati bagian yang kosong', () => {
  assert.equal(ringkasProyek({ lokasi: 'Sayung, Demak', dipasang: '2026-05' }), 'Sayung, Demak · Mei 2026');
  assert.equal(ringkasProyek({ lokasi: 'Sayung, Demak' }), 'Sayung, Demak');
  assert.equal(judulProyek({ judul: 'Kanopi Alderon', lokasi: 'Sayung, Demak' }), 'Kanopi Alderon di Sayung, Demak');
  assert.equal(judulProyek({ judul: 'Kanopi Alderon', lokasi: ' ' }), 'Kanopi Alderon');
});

test('yang tampil cuma yang dinyalakan dan punya foto, terbaru dipasang duluan', () => {
  const hasil = proyekTampil([
    proyek({ id: 'lama', dipasang: '2025-03' }),
    proyek({ id: 'baru', dipasang: '2026-08' }),
    proyek({ id: 'tanpa-bulan', dibuat: '2026-10-05T00:00:00.000Z' }),
    proyek({ id: 'disembunyikan', tampil: false, dipasang: '2026-09' }),
    proyek({ id: 'tanpa-foto', fotos: [], dipasang: '2026-09' }),
  ]);
  assert.deepEqual(
    hasil.map((p) => p.id),
    ['baru', 'lama', 'tanpa-bulan']
  );
  assert.deepEqual(proyekTampil(undefined), []);
});

test('pesan WhatsApp tanpa harga, membawa link halaman proyek', () => {
  const pesan = pesanWaGaleri('3 Putra', { judul: 'Kanopi Alderon', lokasi: 'Sayung, Demak' }, 'https://3putra.id/galeri/gal-1');
  assert.equal(
    pesan,
    'Halo 3 Putra, saya lihat foto Kanopi Alderon di Sayung, Demak dari galeri website. Saya mau yang seperti ini, bisa dibantu?\n\nhttps://3putra.id/galeri/gal-1'
  );
  assert.doesNotMatch(pesan, /Rp/);
});

test('isian wajib: cukup foto, jenisnya sudah terisi; lokasi dan bulan boleh kosong', () => {
  const baru = proyekBaru(new Date('2026-10-12T00:00:00Z'));
  assert.equal(baru.judul, 'Kanopi');
  assert.deepEqual(Object.keys(periksaProyek(isianDariProyek(baru))), ['fotos']);
  assert.deepEqual(periksaProyek({ ...isianDariProyek(baru), fotos: [foto] }), {});
  assert.deepEqual(periksaProyek(isianDariProyek(proyek({ lokasi: '' }))), {});
  assert.ok(periksaProyek({ ...isianDariProyek(proyek({})), judul: '  ' }).judul);
  assert.ok(periksaProyek({ ...isianDariProyek(proyek({})), dipasang: '2026-00' }).dipasang);
});

test('jenis dari daftar dikenali, tulisan sendiri tidak', () => {
  assert.ok(JENIS_PROYEK.every((j) => jenisDariDaftar(j)));
  assert.equal(jenisDariDaftar(' Pagar '), true);
  assert.equal(jenisDariDaftar('Kanopi gerbang'), false);
  assert.equal(jenisDariDaftar(''), false);
});

test('rasio foto dipakai apa adanya, dibatasi, dan foto lama memakai 4:3', () => {
  assert.equal(rasioFoto({ w: 1600, h: 1200 }), 4 / 3);
  assert.equal(rasioFoto({ w: 1200, h: 1600 }), 0.75);
  assert.equal(rasioFoto({ w: 900, h: 1600 }), 2 / 3);
  assert.equal(rasioFoto({ w: 3000, h: 600 }), 16 / 9);
  assert.equal(rasioFoto({}), 4 / 3);
  assert.equal(rasioFoto({ w: 0, h: 800 }), 4 / 3);
});

test('semua foto tetap urut proyek lalu urutan fotonya', () => {
  const a = proyek({ id: 'a', fotos: [{ url: 'a1' }, { url: 'a2' }] });
  const b = proyek({ id: 'b', fotos: [{ url: 'b1' }] });
  assert.deepEqual(
    semuaFoto([a, b]).map((x) => `${x.proyek.id}${x.indeks}`),
    ['a0', 'a1', 'b0']
  );
});

test('pratinjau mengambil foto pertama tiap proyek dulu, lalu foto berikutnya', () => {
  const a = proyek({ id: 'a', fotos: [{ url: 'a1' }, { url: 'a2' }, { url: 'a3' }] });
  const b = proyek({ id: 'b', fotos: [{ url: 'b1' }] });
  const c = proyek({ id: 'c', fotos: [{ url: 'c1' }, { url: 'c2' }] });
  assert.deepEqual(
    fotoPilihan([a, b, c], 5).map((x) => x.foto.url),
    ['a1', 'b1', 'c1', 'a2', 'c2']
  );
  assert.equal(fotoPilihan([a, b, c], 99).length, 6);
  assert.deepEqual(fotoPilihan([], 6), []);
});

test('daftar jenis: yang fotonya paling banyak duluan, nama kosong jadi Lainnya', () => {
  const hasil = daftarJenis([
    proyek({ id: '1', judul: 'Pagar', fotos: [{ url: 'x' }] }),
    proyek({ id: '2', judul: 'Kanopi', fotos: [{ url: 'x' }, { url: 'y' }] }),
    proyek({ id: '3', judul: 'Kanopi', fotos: [{ url: 'z' }] }),
    proyek({ id: '4', judul: ' ', fotos: [{ url: 'x' }] }),
  ]);
  assert.deepEqual(hasil, [
    { nama: 'Kanopi', jumlah: 3 },
    { nama: 'Lainnya', jumlah: 1 },
    { nama: 'Pagar', jumlah: 1 },
  ]);
});

test('isian bolak-balik: kolom kosong jadi tidak ada, preview WA ikut tersimpan', () => {
  const awal = proyek({ dipasang: '2026-05', ukuran: '5 m × 6 m' });
  const hasil = terapkanProyek(awal, { ...isianDariProyek(awal), ukuran: '  ', keterangan: ' Rangka hollow ' });
  assert.equal(hasil.ukuran, undefined);
  assert.equal(hasil.keterangan, 'Rangka hollow');
  assert.equal(hasil.dipasang, '2026-05');
  assert.equal(hasil.fotos[0].og, foto.og);
  assert.equal(hasil.dibuat, awal.dibuat);
});

test('ukuran foto ikut tersimpan, dan ukuran yang tidak lengkap dibuang', () => {
  const awal = proyek({ fotos: [{ url: 'a', w: 1200, h: 1600 }, { url: 'b', w: 800 }, { url: 'c' }] });
  const hasil = terapkanProyek(awal, isianDariProyek(awal));
  assert.deepEqual(hasil.fotos, [{ url: 'a', w: 1200, h: 1600 }, { url: 'b' }, { url: 'c' }]);
});
