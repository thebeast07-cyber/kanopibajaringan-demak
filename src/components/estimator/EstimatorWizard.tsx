'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { angkaId, angkaUkuran, rapikanKetikanUkuran } from '@/lib/estimator/ukuran';
import { CompleteDataset, EstimatorInput, ServiceSchema } from '@/types/domain';
import { calculateEstimate, getTarifBorongan } from '@/lib/estimator/pricingEngine';
import { buildWhatsAppLeadUrl, formatRupiah, teksBahanStandar } from '@/lib/whatsapp';
import { catatIsiUkuran, catatKlikWa } from '@/lib/jejak';

interface EstimatorWizardProps {
  dataset: CompleteDataset;
  initialServiceId?: string;
  /** Di halaman /estimator judulnya jadi h1, karena tidak ada judul lain di halaman itu. */
  sebagaiHalaman?: boolean;
}

/**
 * Kalkulator estimasi untuk model harga borongan.
 *
 * Satu layar: pilih layanan → isi ukuran → harga langsung muncul → lempar ke WhatsApp.
 * Pilihan bahan, rangka, upah, dan finishing TIDAK ditanyakan di sini; harga tiap
 * layanan sudah borongan (lihat pricingRules tiap service). Spesifikasi detail dan
 * pekerjaan tambahan dibahas saat nego & survei lokasi.
 */
export function EstimatorWizard({ dataset, initialServiceId, sebagaiHalaman = false }: EstimatorWizardProps) {
  const services = useMemo(
    () => dataset.services.filter((s) => s.status === 'active'),
    [dataset.services]
  );

  const defaultService = services[0];
  const [selectedServiceId, setSelectedServiceId] = useState<string>(
    initialServiceId || defaultService?.id || ''
  );

  const activeService: ServiceSchema | undefined =
    services.find((s) => s.id === selectedServiceId) || defaultService;

  // Disimpan sebagai teks yang diketik (lihat lib/estimator/ukuran.ts), dibaca jadi angka di bawah.
  const [panjangTeks, setPanjangTeks] = useState('5');
  const [lebarTeks, setLebarTeks] = useState('4');
  const [jumlahTeks, setJumlahTeks] = useState('3');
  const lengthInput = angkaUkuran(panjangTeks);
  const widthInput = angkaUkuran(lebarTeks);
  const quantityInput = angkaUkuran(jumlahTeks);

  const [customerName, setCustomerName] = useState<string>('');
  const [cityOrDistrict, setCityOrDistrict] = useState<string>('');
  const [additionalNotes, setAdditionalNotes] = useState<string>('');
  const [formError, setFormError] = useState<string>('');

  const measurement = activeService?.measurementType ?? 'm2';

  // Chip layanan yang dipilih dibawa ke tengah barisnya, supaya pilihan dari kartu layanan
  // (?layanan=...) tidak tersembunyi di ujung baris yang bisa digeser. Yang digeser cuma baris
  // chip-nya (scrollLeft), jadi halamannya sendiri tidak ikut tergulung.
  const barisLayanan = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const baris = barisLayanan.current;
    const chip = baris?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!baris || !chip) return;
    baris.scrollLeft = chip.offsetLeft - (baris.clientWidth - chip.offsetWidth) / 2;
    // Cukup sekali saat halaman dibuka; klik chip sudah kelihatan di layar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentInput: EstimatorInput = {
    serviceId: activeService?.id ?? '',
    length: lengthInput,
    width: widthInput,
    quantity: quantityInput,
    notes: additionalNotes,
  };

  // Ukuran nol bukan pesanan kecil, tapi pesanan yang belum diisi. Tanpa penjaga ini
  // minimum pengerjaan tetap jalan, dan kalkulator menawarkan Rp 9.420.000 untuk
  // kanopi 0 m². Harga cuma boleh muncul kalau ada ukuran yang beneran diketik.
  const adaUkuran =
    measurement === 'm2'
      ? lengthInput > 0 && widthInput > 0
      : measurement === 'meter'
      ? lengthInput > 0
      : quantityInput > 0;

  const snapshot = useMemo(() => {
    if (!activeService || !adaUkuran) return null;
    try {
      return calculateEstimate(currentInput, dataset).snapshot;
    } catch (err) {
      console.error(err);
      return null;
    }
  }, [currentInput, dataset, activeService, adaUkuran]);

  // Tarif borongan layanan aktif, buat ditampilkan sebagai "785.000 / m²".
  // null kalau pemilik belum mengisi harga: kalkulator jangan menampilkan Rp 0.
  const borongan = activeService ? getTarifBorongan(activeService) : null;
  const adaHargaSama = services.some((s) => getTarifBorongan(s) !== null);
  const bahanStandar = teksBahanStandar(activeService?.bahanStandar);
  const unitLabel =
    borongan?.unitLabel ?? (measurement === 'm2' ? 'm²' : measurement === 'meter' ? 'meter' : 'unit');

  const minimumApplied = snapshot
    ? snapshot.billableUnits.applied > snapshot.billableUnits.actual
    : false;

  const handleOpenWhatsApp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!snapshot) {
      // Dulu di sini cuma `return`, jadi tombolnya diam saja kalau ukurannya kosong.
      setFormError('Isi ukurannya dulu, biar ada angka yang bisa kami bahas.');
      return;
    }
    if (!customerName.trim() || !cityOrDistrict.trim()) {
      setFormError('Isi nama dan lokasi dulu ya, biar kami tahu mau kirim tim ke mana.');
      return;
    }
    setFormError('');

    const url = buildWhatsAppLeadUrl(
      snapshot,
      { customerName, cityOrDistrict, additionalNotes },
      dataset
    );
    catatKlikWa('kalkulator', activeService?.id);
    window.open(url, '_blank');
  };

  if (!activeService) return null;

  const Judul = sebagaiHalaman ? 'h1' : 'h2';

  // outline bawaan dimatikan, jadi penggantinya harus lebih tebal dari sekadar
  // border yang ganti warna: cincin navy dua piksel, kelihatan jelas pas di-Tab (R-32).
  const fokus = 'focus:outline-none focus:border-navy focus:ring-2 focus:ring-navy';
  const numberField = `w-full px-4 min-h-[52px] rounded-xl border border-kertas-garis bg-white text-xl font-heading font-bold text-tinta ${fokus}`;
  const textField = `w-full px-4 min-h-[48px] rounded-xl border border-kertas-garis bg-white text-tinta ${fokus}`;
  const fieldLabel = 'block text-sm font-semibold text-tinta mb-2';
  const hintLabel = 'block text-sm text-tinta-lembut mb-1.5';

  // Ukuran selalu ditulis dengan pola yang sama di seluruh situs (lihat DESIGN.md).
  const ukuranTeks =
    measurement === 'm2'
      ? `${angkaId(lengthInput)} m × ${angkaId(widthInput)} m`
      : measurement === 'meter'
      ? `${angkaId(lengthInput)} meter`
      : `${quantityInput} unit`;

  return (
    <section id="kalkulator" className="py-16 sm:py-20 bg-kertas-dalam text-tinta border-b border-kertas-garis">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-3 mb-8">
          <Judul className="font-heading text-3xl sm:text-4xl font-bold text-navy tracking-tight">
            Berapa biayanya?
          </Judul>
          <p className="text-tinta-lembut leading-relaxed">
            {adaHargaSama
              ? 'Pilih layanan, masukkan ukurannya, harganya akan tampil langsung di sini.'
              : 'Pilih layanan dan masukkan ukurannya, lalu kirim lewat WhatsApp. Kami hitungkan harganya.'}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* ---------- Input ---------- */}
          <div className="lg:col-span-7 bg-white border border-kertas-garis rounded-2xl p-6 sm:p-8 space-y-7">
            {/* min-w-0: fieldset bawaannya selebar isinya, jadi baris chip tidak pernah bisa digeser. */}
            <fieldset className="min-w-0">
              <legend className={fieldLabel}>Mau pasang apa?</legend>
              {/* Di HP satu baris yang digeser, bukan tujuh tombol bertumpuk. Di layar lebar chip turun
                  ke baris berikutnya. Nama di chip dipendekkan sampai tanda " / " (kode bahan), nama
                  lengkapnya tetap jadi nama tombol untuk pembaca layar dan tampil di hasil. */}
              <div
                ref={barisLayanan}
                className="relative -mx-6 sm:-mx-8 px-6 sm:px-8 flex gap-2 overflow-x-auto snap-x pb-2 lg:mx-0 lg:px-0 lg:pb-0 lg:flex-wrap lg:overflow-visible [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {services.map((svc) => {
                  const isActive = svc.id === activeService.id;
                  return (
                    <button
                      key={svc.id}
                      type="button"
                      aria-pressed={isActive}
                      aria-label={svc.title}
                      title={svc.title}
                      onClick={() => setSelectedServiceId(svc.id)}
                      className={`shrink-0 snap-center whitespace-nowrap px-4 min-h-[44px] flex items-center rounded-full border text-sm font-semibold transition-colors ${
                        isActive
                          ? 'bg-navy border-navy text-white'
                          : 'bg-white border-kertas-garis text-tinta hover:border-navy-muda'
                      }`}
                    >
                      {svc.title.split(' / ')[0]}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="pt-6 border-t border-kertas-garis">
              <p className={fieldLabel}>Ukuran</p>
              <p id="ukuran-bantuan" className="text-sm text-tinta-lembut -mt-1 mb-3">
                {measurement === 'unit' ? 'Isi jumlahnya.' : 'Dalam meter. Boleh pakai koma, misalnya 3,5.'}
              </p>

              {measurement === 'm2' && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="panjang" className={hintLabel}>
                      Panjang (meter)
                    </label>
                    <input
                      id="panjang"
                      type="text"
                      inputMode="decimal"
                      autoComplete="off"
                      enterKeyHint="done"
                      value={panjangTeks}
                      onChange={(e) => {
                        setPanjangTeks(rapikanKetikanUkuran(e.target.value));
                        catatIsiUkuran(activeService.id);
                      }}
                      aria-describedby="ukuran-bantuan"
                      className={numberField}
                    />
                  </div>
                  <div>
                    <label htmlFor="lebar" className={hintLabel}>
                      Lebar (meter)
                    </label>
                    <input
                      id="lebar"
                      type="text"
                      inputMode="decimal"
                      autoComplete="off"
                      enterKeyHint="done"
                      value={lebarTeks}
                      onChange={(e) => {
                        setLebarTeks(rapikanKetikanUkuran(e.target.value));
                        catatIsiUkuran(activeService.id);
                      }}
                      aria-describedby="ukuran-bantuan"
                      className={numberField}
                    />
                  </div>
                </div>
              )}

              {measurement === 'meter' && (
                <div>
                  <label htmlFor="panjang" className={hintLabel}>
                    Panjang (meter)
                  </label>
                  <input
                      id="panjang"
                      type="text"
                      inputMode="decimal"
                      autoComplete="off"
                      enterKeyHint="done"
                      value={panjangTeks}
                      onChange={(e) => {
                        setPanjangTeks(rapikanKetikanUkuran(e.target.value));
                        catatIsiUkuran(activeService.id);
                      }}
                      aria-describedby="ukuran-bantuan"
                      className={numberField}
                    />
                </div>
              )}

              {measurement === 'unit' && (
                <div>
                  <label htmlFor="jumlah" className={hintLabel}>
                    Jumlah unit
                  </label>
                  <input
                      id="jumlah"
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      enterKeyHint="done"
                      value={jumlahTeks}
                      onChange={(e) => {
                        setJumlahTeks(rapikanKetikanUkuran(e.target.value, false));
                        catatIsiUkuran(activeService.id);
                      }}
                      aria-describedby="ukuran-bantuan"
                      className={numberField}
                    />
                </div>
              )}

              {snapshot && measurement === 'm2' && (
                <p className="text-sm text-tinta-lembut mt-3">
                  {ukuranTeks} = <strong className="text-tinta">{angkaId(snapshot.billableUnits.actual)} m²</strong>
                </p>
              )}
            </div>

            <p className="text-sm text-tinta-lembut leading-relaxed bg-kertas-dalam rounded-xl p-4">
              Mau bahan lain atau ada pekerjaan tambahan? Tulis di catatan.
            </p>
          </div>

          {/* ---------- Hasil ---------- */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
            <div className="bg-navy text-white rounded-2xl p-6 sm:p-7 space-y-5">
              <div>
                <p className="text-sm text-navy-kabut">Perkiraan biaya</p>
                <p className="font-heading text-lg font-semibold mt-0.5">{activeService.title}</p>
              </div>

              <div>
                {/* Aksen oranye mendarat di sini. Oranye logo lolos kontras di atas navy.
                    Tanpa ukuran, slot ini diisi kalimat, bukan tanda baca: pengunjung
                    perlu tahu apa yang kurang, bukan menebak garis panjang artinya apa. */}
                {snapshot && borongan ? (
                  <p className="font-heading text-4xl sm:text-5xl leading-none font-bold tracking-tight text-oranye">
                    {formatRupiah(snapshot.breakdown.total)}
                  </p>
                ) : !borongan ? (
                  <p className="font-heading text-xl font-semibold text-white leading-snug">
                    Harga {activeService.title} belum ditulis di sini. Kirim ukurannya lewat
                    WhatsApp, nanti kami hitungkan.
                  </p>
                ) : (
                  <p className="font-heading text-xl font-semibold text-navy-kabut leading-snug">
                    Isi ukurannya dulu, harganya nanti tampil di sini.
                  </p>
                )}
                {borongan && snapshot && (
                  <p className="text-sm text-navy-kabut mt-3">
                    {formatRupiah(borongan.rate)} / {unitLabel} × {angkaId(snapshot.billableUnits.applied)}{' '}
                    {unitLabel}
                  </p>
                )}
              </div>

              {minimumApplied && snapshot && borongan && (
                <p className="text-sm text-navy-kabut leading-relaxed bg-navy-tua rounded-xl p-4">
                  Ukurannya {angkaId(snapshot.billableUnits.actual)} {unitLabel}, tapi layanan ini minimum{' '}
                  <strong className="text-white">
                    {angkaId(snapshot.billableUnits.applied)} {unitLabel}
                  </strong>
                  , jadi dihitung segitu.
                </p>
              )}

              {snapshot && snapshot.duration.text && (
                <p className="text-sm text-navy-kabut pt-4 border-t border-navy-muda">
                  Perkiraan pengerjaan {snapshot.duration.text}, dipastikan setelah survei.
                </p>
              )}

              {bahanStandar && (
                <p className="text-sm text-navy-kabut leading-relaxed">
                  <span className="text-white font-semibold">Bahan standar:</span> {bahanStandar}.
                </p>
              )}

              {borongan && (
                <p className="text-sm text-navy-kabut leading-relaxed">
                  Harga borongan, sudah termasuk bahan dan pasang. Ini masih perkiraan, harga pastinya
                  kami kasih setelah survei.
                </p>
              )}
            </div>

            <form
              onSubmit={handleOpenWhatsApp}
              noValidate
              className="bg-white border border-kertas-garis rounded-2xl p-6 space-y-4"
            >
              <div>
                <label htmlFor="nama" className={fieldLabel}>
                  Nama
                </label>
                <input
                  id="nama"
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Nama atau panggilan"
                  aria-invalid={Boolean(formError) && !customerName.trim()}
                  className={textField}
                />
              </div>
              <div>
                <label htmlFor="lokasi" className={fieldLabel}>
                  Lokasi / kecamatan
                </label>
                <input
                  id="lokasi"
                  type="text"
                  value={cityOrDistrict}
                  onChange={(e) => setCityOrDistrict(e.target.value)}
                  placeholder="mis. Sayung, Demak"
                  aria-invalid={Boolean(formError) && !cityOrDistrict.trim()}
                  className={textField}
                />
              </div>
              <div>
                <label htmlFor="catatan" className={fieldLabel}>
                  Catatan (opsional)
                </label>
                <textarea
                  id="catatan"
                  rows={2}
                  value={additionalNotes}
                  onChange={(e) => setAdditionalNotes(e.target.value)}
                  placeholder="Bahan lain, warna, atau permintaan khusus"
                  className={`${textField} py-3 resize-none`}
                />
              </div>

              {/* Pesan kesalahan muncul di tempat, bukan lewat alert() yang bikin
                  orang kehilangan konteks (R-27). */}
              {formError && (
                <p role="alert" className="text-sm text-oranye-gelap bg-kertas-dalam rounded-xl p-3">
                  {formError}
                </p>
              )}

              {/* Sengaja tidak dimatikan pakai `disabled`. Tombol mati tidak bisa
                  di-Tab dan tidak menjelaskan apa-apa; yang ini tetap bisa ditekan
                  dan menjawab sendiri kalau ukurannya belum diisi (R-26, R-32). */}
              <button
                type="submit"
                className="w-full min-h-[52px] bg-oranye hover:bg-oranye-tua text-navy font-bold rounded-xl transition-colors"
              >
                Lanjut chat WhatsApp
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
