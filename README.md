# SINTESA JSONBin Proxy

Aplikasi ini sekarang menggunakan proxy server agar kunci JSONBin tidak terekspos di browser.

## Cara Pakai

1. Salin `.env.example` menjadi `.env`
2. Isi `JSONBIN_KEY` dan `JSONBIN_BIN_ID` dengan kredensial JSONBin Anda
3. Jalankan:

```bash
npm install
npm start
```

4. Buka `http://localhost:3000/index.html`

## Keamanan

- Kunci API JSONBin disimpan hanya di server (`.env`)
- Browser hanya memanggil endpoint proxy `/api/reports`
- Ini mencegah siapa pun melihat kunci master melalui DevTools
