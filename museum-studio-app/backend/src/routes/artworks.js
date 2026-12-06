import { Hono } from "hono";
import { z } from "zod";

const artworks = new Hono();

// Syarat data karya yang dikirim
const syaratKarya = z.object({
  title: z.string().min(1, "Judul wajib diisi"),
  medium: z.string().min(1, "Medium wajib diisi"),
  imageUrl: z.string().min(1, "Gambar atau URL wajib diisi"),
  description: z.string().min(1, "Deskripsi wajib diisi"),
});

// Penyimpanan sementara selama server nyala
export const daftarKarya = [];
let nomorIdBerikutnya = 1;

// Ambil semua karya
artworks.get("/", (c) => {
  return c.json({
    sukses: true,
    total: daftarKarya.length,
    data: daftarKarya,
  });
});

// Tambah karya baru
artworks.post("/", async (c) => {
  try {
    const dataKiriman = await c.req.json();
    const hasilCek = syaratKarya.safeParse(dataKiriman);

    // Kalau ada isian yang kosong atau salah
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

    // Buat data karya baru + kasih ID urut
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
  } catch (err) {
    return c.json(
      {
        sukses: false,
        pesan: "Format JSON tidak valid",
      },
      400
    );
  }
});

export default artworks;