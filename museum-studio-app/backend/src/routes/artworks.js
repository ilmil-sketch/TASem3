import { Hono } from "hono";
import { z } from "zod";

const artworks = new Hono();

const syaratKarya = z.object({
  title: z.string().min(1, "Judul wajib diisi"),
  medium: z.string().min(1, "Medium wajib diisi"),
  imageUrl: z.string().min(1, "Gambar atau URL wajib diisi"),
  description: z.string().min(1, "Deskripsi wajib diisi"),
});

export const daftarKarya = [];
let nomorIdBerikutnya = 1;

artworks.get("/", (c) => {
  return c.json({
    sukses: true,
    total: daftarKarya.length,
    data: daftarKarya,
  });
});

artworks.post("/", async (c) => {
  try {
    const dataKiriman = await c.req.json();
    const hasilCek = syaratKarya.safeParse(dataKiriman);

    if (!hasilCek.success) {
      return c.json(
        {
          sukses: false,
          pesan: "Data karya tidak valid",
          errors: hasilCek.error.flatten(),
        },
        400
      );
    }

    const karyaBaru = {
      id: nomorIdBerikutnya,
      title: hasilCek.data.title,
      medium: hasilCek.data.medium,
      imageUrl: hasilCek.data.imageUrl,
      description: hasilCek.data.description,
    };

    nomorIdBerikutnya = nomorIdBerikutnya + 1;
    daftarKarya.push(karyaBaru);

    return c.json(
      {
        sukses: true,
        pesan: "Karya berhasil disimpan",
        data: karyaBaru,
      },
      201
    );
  } catch {
    return c.json(
      {
        sukses: false,
        pesan: "Format JSON tidak valid",
      },
      400
    );
  }
});

artworks.delete("/:id", (c) => {
  const idDicari = Number(c.req.param("id"));
  const idx = daftarKarya.findIndex((art) => Number(art.id) === idDicari);

  if (idx === -1) {
    return c.json(
      {
        sukses: false,
        pesan: "Karya tidak ditemukan",
      },
      404
    );
  }

  const [terhapus] = daftarKarya.splice(idx, 1);

  return c.json({
    sukses: true,
    pesan: "Karya berhasil dihapus",
    data: terhapus,
  });
});

export default artworks;