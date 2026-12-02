import { Hono } from "hono"
import { z } from "zod"
import { zValidator } from "@hono/zod-validator"
import { artworksStore } from "./artworks.js"

const exhibitionsRoute = new Hono()

const exhibitionsStore = []

const exhibitionSchema = z.object({
  title: z.string().min(3, "Nama ruang museum minimal 3 karakter").max(100),
  themeDesc: z.string().optional().default(""),
  items: z.array(
    z.object({
      artworkId: z.number(),
      orderIndex: z.number().int().min(1),
      curatorNote: z.string().optional().default("")
    })
  ).min(1, "Pilih minimal 1 karya untuk dipajang")
})

exhibitionsRoute.get("/", (c) => {
  return c.json({ sukses: true, total: exhibitionsStore.length, data: exhibitionsStore })
})

exhibitionsRoute.post(
  "/",
  zValidator("json", exhibitionSchema, (result, c) => {
    if (!result.success) {
      return c.json({
        sukses: false,
        pesan: "Validasi ruang museum gagal",
        error: result.error.flatten().fieldErrors
      }, 400)
    }
  }),
  (c) => {
    const body = c.req.valid("json")

    const allExist = body.items.every((item) =>
      artworksStore.some((art) => art.id === item.artworkId)
    )
    if (!allExist) {
      return c.json({ sukses: false, pesan: "Ada ID karya yang tidak ditemukan di galeri" }, 400)
    }

    const newMuseum = {
      id: exhibitionsStore.length + 1,
      title: body.title,
      themeDesc: body.themeDesc,
      items: body.items
    }
    exhibitionsStore.push(newMuseum)
    return c.json({ sukses: true, pesan: "Ruang museum berhasil dibuat", data: newMuseum }, 201)
  }
)

exhibitionsRoute.get("/:id", (c) => {
  const id = Number(c.req.param("id"))
  const museum = exhibitionsStore.find((e) => e.id === id)
  if (!museum) {
    return c.json({ sukses: false, pesan: "Ruang museum tidak ditemukan" }, 404)
  }

  const works = museum.items
    .slice()
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .map((item) => ({
      orderIndex: item.orderIndex,
      curatorNote: item.curatorNote,
      artwork: artworksStore.find((art) => art.id === item.artworkId)
    }))

  return c.json({
    sukses: true,
    data: {
      id: museum.id,
      title: museum.title,
      themeDesc: museum.themeDesc,
      works
    }
  })
})

export default exhibitionsRoute