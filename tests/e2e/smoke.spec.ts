import { test, expect } from '@playwright/test';

test.describe('Halaman depan', () => {
  test('terbuka tanpa error, memperkenalkan 3 Putra, dan tidak pernah menampilkan Rp 0', async ({ page }) => {
    const galat: string[] = [];
    page.on('pageerror', (e) => galat.push(e.message));

    const res = await page.goto('/');
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Kanopi, pagar, sampai booth container.');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Mau bentuk seperti apa, kami siap kerjakan.');
    // Kalkulator tidak lagi di halaman depan: tombolnya membawa ke /estimator.
    await expect(page.locator('#kalkulator')).toHaveCount(0);
    await expect(page.getByRole('link', { name: /Cek harga|Masukkan ukuran/ }).first()).toHaveAttribute('href', /\/estimator/);

    const teks = (await page.locator('body').innerText()).replace(/ /g, ' ');
    expect(teks).not.toMatch(/Rp 0(?![\d.])/);
    expect(galat).toEqual([]);
  });
});

test.describe('Halaman kalkulator', () => {
  test('terbuka tanpa error dan tidak pernah menampilkan Rp 0', async ({ page }) => {
    const galat: string[] = [];
    page.on('pageerror', (e) => galat.push(e.message));

    const res = await page.goto('/estimator');
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Berapa biayanya?');
    await expect(page.locator('#kalkulator')).toBeVisible();

    const teks = (await page.locator('body').innerText()).replace(/ /g, ' ');
    expect(teks).not.toMatch(/Rp 0(?![\d.])/);
    expect(galat).toEqual([]);
  });

  test('id layanan yang tidak dikenal diabaikan, kalkulator mulai dari layanan pertama', async ({ page }) => {
    const res = await page.goto('/estimator?layanan=tidak-ada');
    expect(res?.status()).toBe(200);
    await expect(page.locator('#kalkulator')).toBeVisible();
    await expect(page.locator('#kalkulator button[aria-pressed="true"]')).toHaveCount(1);
  });
});
