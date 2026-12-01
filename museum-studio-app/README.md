# Museum & Digital Art Studio

Aplikasi galeri karya digital/desain dengan fitur kurasi ruang pamer (Mode Museum) dan kanvas studio ringan.

## Stack Teknologi
- **Frontend:** Vue.js 3 (Vite, Pinia, Vue Router)
- **Backend:** Hono.js + Zod Validator
- **Database:** Cloudflare D1 + Drizzle ORM

## Roadmap Nyicil
- [ ] **Fase 1 (Pertemuan 10):** Setup `/backend` Hono + Zod + endpoint in-memory (`artworks` & `exhibitions`)
- [ ] **Fase 2 (Pertemuan 11):** Setup Cloudflare D1 & skema Drizzle ORM (`users`, `artworks`, `exhibitions`, `exhibition_items`)
- [ ] **Fase 3 (Pertemuan 12):** Auth Register/Login + JWT & proteksi rute
- [ ] **Fase 4 (Pertemuan 13):** Setup `/frontend` Vue 3 (Galeri, Studio Canvas, Mode Museum) + integrasi API
- [ ] **Fase 5 (Pertemuan 14–16):** Deploy Cloudflare Workers & Pages + audit akhir