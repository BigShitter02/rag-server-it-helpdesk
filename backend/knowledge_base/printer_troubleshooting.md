
@'
# Panduan Troubleshooting Printer

## 1. Printer Tidak Bisa Mencetak

Gejala:
- Dokumen tidak keluar saat perintah print.
- Status printer menunjukkan Offline.
- Dokumen tertahan di Print Queue.

Penyebab:
- Kabel USB tidak terhubung dengan benar.
- Koneksi jaringan printer terputus.
- Driver printer bermasalah.
- Print Spooler mengalami gangguan.

Langkah Penanganan:
1. Periksa kabel USB atau koneksi jaringan printer.
2. Pastikan printer dalam keadaan menyala.
3. Periksa status printer pada Windows.
4. Buka Print Queue dan hapus dokumen yang tertahan jika diperlukan.
5. Restart layanan Print Spooler jika masalah berlanjut.
6. Lakukan pengujian cetak kembali.

## 2. Printer Menampilkan Status Offline

Gejala:
- Printer tidak dapat menerima perintah cetak.
- Windows menunjukkan status Offline.

Langkah Penanganan:
1. Pastikan printer menyala.
2. Periksa koneksi USB atau jaringan.
3. Pastikan komputer terhubung ke jaringan yang sama jika menggunakan printer jaringan.
4. Periksa pengaturan printer pada Windows.
5. Coba cetak halaman pengujian.

## 3. Printer Tidak Terdeteksi Komputer

Gejala:
- Printer tidak muncul pada daftar perangkat.
- Windows tidak mengenali printer.

Langkah Penanganan:
1. Periksa kabel dan port USB.
2. Coba gunakan port USB lain.
3. Buka Device Manager.
4. Periksa apakah perangkat printer terdeteksi.
5. Instal atau perbarui driver printer sesuai model perangkat.
6. Restart komputer dan lakukan pengujian kembali.
'@ | Set-Content -Path .\knowledge_base\printer_troubleshooting.md -Encoding UTF8
