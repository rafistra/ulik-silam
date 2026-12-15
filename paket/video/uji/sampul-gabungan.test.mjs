import test from 'node:test';
import assert from 'node:assert/strict';
import { teksSampul } from '../sampul-gabungan.mjs';

const BAWAAN = { penanda: 'Seri lengkap', latar: 'Kisah Inggit', judul: 'Sampai ke Gerbang' };

test('teksSampul: tanpa simpanan memakai bawaan', () => {
  assert.deepEqual(teksSampul({}, BAWAAN), BAWAAN);
  assert.deepEqual(teksSampul(undefined, BAWAAN), BAWAAN);
});

test('teksSampul: penanda dan latar boleh kosong, judul kosong kembali ke bawaan', () => {
  assert.deepEqual(teksSampul({ penanda: '', latar: ' Bandung ', judul: ' ' }, BAWAAN), { penanda: '', latar: 'Bandung', judul: 'Sampai ke Gerbang' });
});
