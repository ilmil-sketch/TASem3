import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { daftarKarya } from "./artworks.js";
import { buatHandlerTambahItemPameran } from "../exhibitionItems.js";

const exhibitionsRoute = new Hono();

export const daftarPameran = [];

const syaratPameran = z.object({
  title: z.string().min(3, "Nama ruang museum minimal 3 karakter").max(100),
  themeDesc: z.string().optional().default(""),
  coverIcon: z.string().optional().default("gallery"),
  coverArtworkId: z.number().nullable().optional().default(null),
  items: z
    .array(
      z.object({
        artworkId: z.number(),
        orderIndex: z.number().int().min(1),
        curatorNote: z.string().optional().default(""),
      })
    )
    .optional()
    .default([]),
});

exhibitionsRoute.get("/", (c) => {
  // Bersihkan otomatis item yang ID karyanya sudah terhapus dari koleksi
  const idKaryaAda = new Set(daftarKarya.map((a) => Number(a.id)));
  for (const ruang of daftarPameran) {
    ruang.items = ruang.items.filter((it) => idKaryaAda.has(Number(it.artworkId)));
    if (ruang.coverArtworkId && !idKaryaAda.has(Number(ruang.coverArtworkId))) {
      ruang.coverArtworkId = null;
    }
  }

  return c.json({
    sukses: true,
    total: daftarPameran.length,
    data: daftarPameran,
  });
});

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

    for (const item of dataValid.items) {
      const karyaDitemukan = daftarKarya.find((art) => Number(art.id) === Number(item.artworkId));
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

    const idBaru =
      daftarPameran.length > 0
        ? Math.max(...daftarPameran.map((e) => Number(e.id) || 0)) + 1
        : 1;

    const ruangBaru = {
      id: idBaru,
      title: dataValid.title,
      themeDesc: dataValid.themeDesc,
      coverIcon: dataValid.coverIcon,
      coverArtworkId: dataValid.coverArtworkId ?? null,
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

exhibitionsRoute.patch("/:id/cover", async (c) => {
  const idRuangan = Number(c.req.param("id"));
  const ruangan = daftarPameran.find((item) => Number(item.id) === idRuangan);

  if (!ruangan) {
    return c.json({ sukses: false, pesan: "Ruang pameran tidak ditemukan" }, 404);
  }

  let body = {};
  try {
    body = await c.req.json();
  } catch {
    return c.json({ sukses: false, pesan: "Format JSON tidak valid" }, 400);
  }

  ruangan.coverArtworkId = body.coverArtworkId ? Number(body.coverArtworkId) : null;

  return c.json({
    sukses: true,
    pesan: "Sampul ruang pameran diperbarui",
    data: ruangan,
  });
});

const handlerTambahItem = buatHandlerTambahItemPameran(daftarPameran, daftarKarya);

exhibitionsRoute.post("/:id/items", async (c) => {
  try {
    return await handlerTambahItem(c);
  } catch {
    return c.json(
      { sukses: false, pesan: "Gagal menambahkan karya ke ruangan" },
      500
    );
  }
});

exhibitionsRoute.delete("/:id/items/:orderIndex", (c) => {
  const idRuangan = Number(c.req.param("id"));
  const urutan = Number(c.req.param("orderIndex"));
  const ruangan = daftarPameran.find((e) => Number(e.id) === idRuangan);

  if (!ruangan) {
    return c.json({ sukses: false, pesan: "Ruang museum tidak ditemukan" }, 404);
  }

  const idxItem = ruangan.items.findIndex((it) => Number(it.orderIndex) === urutan);
  if (idxItem === -1) {
    return c.json(
      { sukses: false, pesan: "Karya di urutan tersebut tidak ditemukan di ruangan" },
      404
    );
  }

  const [terhapus] = ruangan.items.splice(idxItem, 1);
  if (terhapus && Number(ruangan.coverArtworkId) === Number(terhapus.artworkId)) {
    ruangan.coverArtworkId = null;
  }

  return c.json({
    sukses: true,
    pesan: "Karya berhasil dilepas dari ruang pameran",
    data: ruangan,
  });
});

exhibitionsRoute.delete("/:id", (c) => {
  const idDicari = Number(c.req.param("id"));
  const idx = daftarPameran.findIndex((e) => Number(e.id) === idDicari);

  if (idx === -1) {
    return c.json({ sukses: false, pesan: "Ruang museum tidak ditemukan" }, 404);
  }

  const [terhapus] = daftarPameran.splice(idx, 1);
  return c.json({
    sukses: true,
    pesan: "Ruang pameran berhasil dihapus",
    data: terhapus,
  });
});

exhibitionsRoute.get("/:id", (c) => {
  const idDicari = Number(c.req.param("id"));
  const ruang = daftarPameran.find((e) => Number(e.id) === idDicari);

  if (!ruang) {
    return c.json(
      {
        sukses: false,
        pesan: "Ruang museum tidak ditemukan",
      },
      404
    );
  }

  const itemTerurut = [...ruang.items].sort((a, b) => a.orderIndex - b.orderIndex);
  const karyaTerpasang = [];

  for (const item of itemTerurut) {
    const detailKarya = daftarKarya.find((art) => Number(art.id) === Number(item.artworkId));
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
      coverIcon: ruang.coverIcon || "gallery",
      coverArtworkId: ruang.coverArtworkId ?? null,
      works: karyaTerpasang,
    },
  });
});

export default exhibitionsRoute;