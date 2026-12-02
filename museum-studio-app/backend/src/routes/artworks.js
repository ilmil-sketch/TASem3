import { Hono } from "hono"
import { z } from "zod"
import { zValidator } from "@hono/zod-validator"

const artworksRoute = new Hono()

// Data sementara (nanti kalau sudah masuk materi D1, ini diganti database)
export const artworksStore = [
  {
    id: 1,
    title: "Senja di Atas Kanvas",
    medium: "digital_art",
    imageUrl: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=800",
    description: "Eksplorasi warna ungu gelap dan cahaya tipis."
  },
  {
    id: 2,
    title: "Poster Aksara Sunyi",
    medium: "graphic_design",
    imageUrl: "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=800",
    description: "Tipografi eksperimental minimalis."
  }
]

const artworkSchema = z.object({
  title: z.string().min(3, "Judul minimal 3 karakter").max(100),
  medium: z.enum(["digital_art", "graphic_design", "sketch"]),
  imageUrl: z.string().min(5, "URL atau data gambar wajib diisi"),
  description: z.string().optional().default("")
})

// Ambil semua karya
artworksRoute.get("/", (c) => {
  const medium = c.req.query("medium")
  const data = medium
    ? artworksStore.filter((item) => item.medium === medium)
    : artworksStore
  return c.json({ sukses: true, total: data.length, data })
})

// Tambah karya baru
artworksRoute.post(
  "/",
  zValidator("json", artworkSchema, (result, c) => {
    if (!result.success) {
      return c.json({
        sukses: false,
        pesan: "Validasi karya gagal",
        error: result.error.flatten().fieldErrors
      }, 400)
    }
  }),
  (c) => {
    const body = c.req.valid("json")
    const newItem = { id: artworksStore.length + 1, ...body }
    artworksStore.push(newItem)
    return c.json({ sukses: true, pesan: "Karya berhasil disimpan", data: newItem }, 201)
  }
)

export default artworksRoute