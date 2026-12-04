import { Hono } from "hono";
import { z } from "zod";

const artworks = new Hono();

const artworkSchema = z.object({
  title: z.string().min(1, "Judul wajib diisi"),
  medium: z.string().min(1, "Medium wajib diisi"),
  imageUrl: z.string().min(1, "Gambar atau URL wajib diisi"),
  description: z.string().min(1, "Deskripsi wajib diisi")
});

export const artworksStore = [];
let nextId = 1;

artworks.get("/", (c) => {
  return c.json({
    sukses: true,
    total: artworksStore.length,
    data: artworksStore
  });
});

artworks.post("/", async (c) => {
  try {
    const body = await c.req.json();
    const parsed = artworkSchema.safeParse(body);

    if (!parsed.success) {
      return c.json(
        {
          sukses: false,
          pesan: "Data karya tidak valid",
          errors: parsed.error.flatten()
        },
        400
      );
    }

    const newArtwork = {
      id: nextId++,
      ...parsed.data
    };

    artworksStore.push(newArtwork);

    return c.json(
      {
        sukses: true,
        pesan: "Karya berhasil disimpan",
        data: newArtwork
      },
      201
    );
  } catch (err) {
    return c.json(
      {
        sukses: false,
        pesan: "Format JSON tidak valid"
      },
      400
    );
  }
});

export default artworks;