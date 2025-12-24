# Puti Laundry - Frontend

Frontend aplikasi untuk sistem manajemen laundry Puti Laundry.

## Teknologi

- React 18
- Vite
- Tailwind CSS
- React Router
- Axios

## Instalasi

```bash
npm install
```

## Menjalankan Development Server

```bash
npm run dev
```

Aplikasi akan berjalan di `http://localhost:5173`

## Build untuk Production

```bash
npm run build
```

## Konfigurasi

Buat file `.env` di folder `frontend` dengan konfigurasi berikut:

```env
VITE_MIDTRANS_CLIENT_KEY=your_client_key_here
VITE_MIDTRANS_IS_PRODUCTION=false
```

Lihat `../PAYMENT_SETUP.md` untuk informasi lebih lanjut tentang setup payment gateway.
