import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { daftarKarya } from "./artworks.js";
import { buatHandlerTambahItemPameran } from "../exhibitionItems.js";

const exhibitionsRoute = new Hono();

// Penyimpanan sementara ruang pameran selama server nyala
const daftarPameran = [];

// Syarat data saat bikin ruang pameran baru
const syaratPameran = z.object({
  title: z.string().min(3, "Nama ruang museum minimal 3 karakter").max(100),
  themeDesc: z.string().optional().default(""),
  items: z
    .array(
      z.object({
        artworkId: z.number(),
        orderIndex: z.number().int().min(1),
        curatorNote: z.string().optional().default(""),
      })
    )
    .min(1, "Pilih minimal 1 karya untuk dipajang"),
});

// Ambil semua ruang pameran
exhibitionsRoute.get("/", (c) => {
  return c.json({
    sukses: true,
    total: daftarPameran.length,
    data: daftarPameran,
  });
});

// Buat ruang pameran baru
exhibitionsRoute.post(
  "/",
  zValidator("json", syaratPameran, (result, c) => {
    if (!result.success) {
      return c.json(
        {
          sukses: false,
          pesan: "Validasi ruang museum gagal",
          error: result.error.flatten().fieldErrors,
        },
        400
      );
    }
  }),
  (c) => {
    const dataValid = c.req.valid("json");

    // Cek satu per satu: apakah semua ID karya yang dipilih benar-benar ada di daftarKarya?
    for (const item of dataValid.items) {
      const karyaDitemukan = daftarKarya.find((art) => art.id === item.artworkId);
      if (!karyaDitemukan) {
        return c.json(
          {
            sukses: false,
            pesan: "Ada ID karya yang tidak ditemukan di galeri",
          },
          400
        );
      }
    }

    // Buat data ruang pameran baru
    const ruangBaru = {
      id: daftarPameran.length + 1,
      title: dataValid.title,
      themeDesc: dataValid.themeDesc,
      items: dataValid.items,
    };

    daftarPameran.push(ruangBaru);

    return c.json(
      {
        sukses: true,
        pesan: "Ruang museum berhasil dibuat",
        data: ruangBaru,
      },
      201
    );
  }
);

// Tambah satu karya baru ke ruang pameran yang sudah ada
exhibitionsRoute.post(
  "/:id/items",
  buatHandlerTambahItemPameran(daftarPameran, daftarKarya)
);

// Ambil detail satu ruang pameran berdasarkan ID
exhibitionsRoute.get("/:id", (c) => {
  const idDicari = Number(c.req.param("id"));
  const ruang = daftarPameran.find((e) => e.id === idDicari);

  if (!ruang) {
    return c.json(
      {
        sukses: false,
        pesan: "Ruang museum tidak ditemukan",
      },
      404
    );
  }

  // Salin daftar item lalu urutkan dari orderIndex paling kecil ke besar
  const itemTerurut = [...ruang.items].sort((a, b) => a.orderIndex - b.orderIndex);

  // Gabungkan tiap item dengan data lengkap karyanya
  const karyaTerpasang = [];
  for (const item of itemTerurut) {
    const detailKarya = daftarKarya.find((art) => art.id === item.artworkId);
    karyaTerpasang.push({
      orderIndex: item.orderIndex,
      curatorNote: item.curatorNote,
      artwork: detailKarya,
    });
  }

  return c.json({
    sukses: true,
    data: {
      id: ruang.id,
      title: ruang.title,
      themeDesc: ruang.themeDesc,
      works: karyaTerpasang,
    },
  });
});

export default exhibitionsRoute;