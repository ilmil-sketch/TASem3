# Arsitektur Sistem — Galeri, Studio & Mode Museum

## 1. Alur Pengguna (User Flow)

```mermaid
flowchart TD
    Start([User Buka Aplikasi]) --> CheckAuth{Sudah Login?}

    CheckAuth -- Belum --> PublicView[Lihat Galeri & Museum Publik]
    PublicView --> AuthPage[/Login atau Register/]

    CheckAuth -- Sudah --> Dashboard[Menu Utama Kreator]
    AuthPage --> Dashboard

    Dashboard --> Studio[1. Studio Gambar / Desain]
    Dashboard --> Gallery[2. Galeri Karya]
    Dashboard --> Curate[3. Kurasi Ruang Museum]

    Studio --> DrawMode{Pilih Alat}
    DrawMode --> CanvasFree[Kanvas Kuas Bebas]
    DrawMode --> DesignLite[Bentuk / Teks / Latar]
    CanvasFree --> SaveArt[Simpan ke Galeri]
    DesignLite --> SaveArt

    SaveArt --> Gallery
    Gallery --> ManageArt[Lihat / Filter / Edit / Hapus Karya]

    ManageArt --> SelectWorks[Pilih Karya untuk Dipajang]
    SelectWorks --> Curate
    Curate --> SetOrder[Atur Urutan Pajang & Catatan Kurator]
    SetOrder --> MuseumMode[4. Mode Museum: Tampilan Pameran]
```

## 2. Arsitektur Teknis

```mermaid
flowchart LR
    subgraph Frontend ["Vue.js 3 - Cloudflare Pages"]
        UI_Studio["Studio Canvas"]
        UI_Gallery["Halaman Galeri"]
        UI_Museum["Mode Museum"]
        Pinia["Pinia Store & apiFetch"]

        UI_Studio --> Pinia
        UI_Gallery --> Pinia
        UI_Museum --> Pinia
    end

    subgraph Backend ["Hono.js - Cloudflare Workers"]
        MW["Middleware: CORS, Logger, JWT Auth"]
        Zod["Zod Validator"]
        R_Auth["/api/auth"]
        R_Art["/api/artworks"]
        R_Exh["/api/exhibitions"]

        MW --> Zod
        Zod --> R_Auth
        Zod --> R_Art
        Zod --> R_Exh
    end

    subgraph Database ["Cloudflare D1 + Drizzle ORM"]
        T_Users[("users")]
        T_Art[("artworks")]
        T_Exh[("exhibitions")]
        T_Items[("exhibition_items")]
    end

    Pinia <-->|"JSON + Bearer Token"| MW
    R_Auth <--> T_Users
    R_Art <--> T_Art
    R_Exh <--> T_Exh
    R_Exh <--> T_Items
```

## 3. Relasi Data (ERD Singkat)

```mermaid
erDiagram
    USERS ||--o{ ARTWORKS : "membuat"
    USERS ||--o{ EXHIBITIONS : "mengkurasi"
    EXHIBITIONS ||--o{ EXHIBITION_ITEMS : "memiliki"
    ARTWORKS ||--o{ EXHIBITION_ITEMS : "dipajang_di"

    USERS {
        int id PK
        string nama
        string email
        string password_hash
    }
    ARTWORKS {
        int id PK
        int user_id FK
        string title
        string medium
        string image_url
        string description
    }
    EXHIBITIONS {
        int id PK
        int user_id FK
        string title
        string theme_desc
        boolean is_public
    }
    EXHIBITION_ITEMS {
        int id PK
        int exhibition_id FK
        int artwork_id FK
        int order_index
        string curator_note
    }
```