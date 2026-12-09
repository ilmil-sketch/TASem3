// Batas ukuran kanvas biar nggak terlalu kecil atau terlalu besar
const BATAS_MIN_KANVAS = 200;
const BATAS_MAX_KANVAS = 1600;
const UKURAN_AWAL_KANVAS = 600;
const BATAS_RIWAYAT = 25;

window.canvasStudioMixin = {
  data() {
    return {
      // Alur bikin karya: "setup" -> "draw" -> "details"
      createStep: "setup",
      // true = dari kanvas, false = dari URL gambar
      fromCanvas: true,

      // Pilihan ukuran kanvas cepat
      canvasPresets: [
        { name: "1:1 Persegi", width: 600, height: 600 },
        { name: "4:3 Lanskap", width: 800, height: 600 },
        { name: "3:4 Potret", width: 600, height: 800 },
        { name: "16:9 Lebar", width: 960, height: 540 }
      ],

      // Pengaturan ukuran dan warna latar kanvas
      canvasConfig: {
        width: 600,
        height: 600,
        bgColor: "#1a122e"
      },

      // Nyimpan gambar sementara saat pindah langkah
      savedCanvasSnapshot: null,

      // Keadaan saat menggambar
      isDrawing: false,
      titikSebelumIni: null,

      // Pengaturan alat gambar: "pen", "eraser", atau "fill"
      tool: "pen",
      brushColor: "#e9d5ff",
      brushSize: 4,

      // Riwayat undo dan redo (isinya data URL gambar tiap langkah)
      undoStack: [],
      redoStack: []
    };
  },

  methods: {
    // 1. Urusan alur langkah dan ukuran kanvas
    resetCanvasWorkflow() {
      this.createStep = "setup";
      this.savedCanvasSnapshot = null;
      this.fromCanvas = true;
      this.undoStack = [];
      this.redoStack = [];
    },

    selectPreset(preset) {
      this.canvasConfig.width = preset.width;
      this.canvasConfig.height = preset.height;
    },

    async enterStudio() {
      this.fromCanvas = true;
      this.createStep = "draw";
      await Vue.nextTick();
      this.initCanvas();
    },

    skipToUrlForm() {
      this.fromCanvas = false;
      this.newArtwork.imageUrl =
        "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=800";
      this.createStep = "details";
    },

    batasiUkuranKanvas(nilai) {
      let angka = Number(nilai);
      if (!angka) angka = UKURAN_AWAL_KANVAS;
      if (angka < BATAS_MIN_KANVAS) return BATAS_MIN_KANVAS;
      if (angka > BATAS_MAX_KANVAS) return BATAS_MAX_KANVAS;
      return angka;
    },

    // 2. Menyiapkan kanvas dan memuat gambar tersimpan bila ada
    initCanvas() {
      const kanvas = this.$refs.canvasRef;
      if (!kanvas) return;

      kanvas.width = this.batasiUkuranKanvas(this.canvasConfig.width);
      kanvas.height = this.batasiUkuranKanvas(this.canvasConfig.height);

      const ctx = kanvas.getContext("2d", { willReadFrequently: true });
      ctx.fillStyle = this.canvasConfig.bgColor;
      ctx.fillRect(0, 0, kanvas.width, kanvas.height);

      // Kalau ada gambar dari riwayat/snapshot, tempelkan ke kanvas
      const gambarSumber = this.savedCanvasSnapshot;
      if (gambarSumber) {
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, 0, 0);
          if (this.undoStack.length === 0) {
            this.simpanKeUndo();
          }
        };
        img.src = gambarSumber;
      } else {
        this.undoStack = [];
        this.redoStack = [];
        this.simpanKeUndo();
      }
    },

    // 3. Riwayat undo / redo
    simpanKeUndo() {
      const kanvas = this.$refs.canvasRef;
      if (!kanvas) return;

      const snapshot = kanvas.toDataURL("image/png");
      this.undoStack.push(snapshot);

      if (this.undoStack.length > BATAS_RIWAYAT) {
        this.undoStack.shift();
      }

      // Setiap ada aksi baru, redo lama dihapus
      this.redoStack = [];
    },

    terapkanGambarKeKanvas(dataUrl) {
      const kanvas = this.$refs.canvasRef;
      if (!kanvas || !dataUrl) return;

      const ctx = kanvas.getContext("2d", { willReadFrequently: true });
      const img = new Image();
      img.onload = () => {
        ctx.clearRect(0, 0, kanvas.width, kanvas.height);
        ctx.drawImage(img, 0, 0);
      };
      img.src = dataUrl;
    },

    undoCanvas() {
      // Sisakan minimal 1 kondisi awal di undoStack
      if (this.undoStack.length <= 1) return;

      const kondisiSekarang = this.undoStack.pop();
      this.redoStack.push(kondisiSekarang);

      const kondisiSebelumnya = this.undoStack[this.undoStack.length - 1];
      this.terapkanGambarKeKanvas(kondisiSebelumnya);
    },

    redoCanvas() {
      if (this.redoStack.length === 0) return;

      const kondisiBerikutnya = this.redoStack.pop();
      this.undoStack.push(kondisiBerikutnya);
      this.terapkanGambarKeKanvas(kondisiBerikutnya);
    },

    // 4. Menggambar, menghapus, dan mengisi warna area
    getCanvasPos(event) {
      const kanvas = this.$refs.canvasRef;
      const kotak = kanvas.getBoundingClientRect();

      return {
        x: Math.floor(((event.clientX - kotak.left) * kanvas.width) / kotak.width),
        y: Math.floor(((event.clientY - kotak.top) * kanvas.height) / kotak.height)
      };
    },

    ubahHexKeRgb(hex) {
      const bersih = hex.replace("#", "");
      return [
        parseInt(bersih.slice(0, 2), 16),
        parseInt(bersih.slice(2, 4), 16),
        parseInt(bersih.slice(4, 6), 16)
      ];
    },

    pikselMirip(data, idx, target, toleransi = 24) {
      return (
        Math.abs(data[idx] - target[0]) <= toleransi &&
        Math.abs(data[idx + 1] - target[1]) <= toleransi &&
        Math.abs(data[idx + 2] - target[2]) <= toleransi &&
        Math.abs(data[idx + 3] - target[3]) <= toleransi
      );
    },

    fillArea(titikAwal) {
      const kanvas = this.$refs.canvasRef;
      if (!kanvas) return;

      const ctx = kanvas.getContext("2d", { willReadFrequently: true });
      const { width, height } = kanvas;

      if (titikAwal.x < 0 || titikAwal.x >= width || titikAwal.y < 0 || titikAwal.y >= height) {
        return;
      }

      const gambarData = ctx.getImageData(0, 0, width, height);
      const piksel = gambarData.data;
      const idxAwal = (titikAwal.y * width + titikAwal.x) * 4;

      const warnaLama = [
        piksel[idxAwal],
        piksel[idxAwal + 1],
        piksel[idxAwal + 2],
        piksel[idxAwal + 3]
      ];

      const [rBaru, gBaru, bBaru] = this.ubahHexKeRgb(this.brushColor);
      const warnaBaru = [rBaru, gBaru, bBaru, 255];

      // Kalau warnanya sudah sama, nggak perlu diwarnai ulang
      if (
        warnaLama[0] === warnaBaru[0] &&
        warnaLama[1] === warnaBaru[1] &&
        warnaLama[2] === warnaBaru[2] &&
        warnaLama[3] === warnaBaru[3]
      ) {
        return;
      }

      const sudahDicek = new Uint8Array(width * height);
      const antrean = [titikAwal.x, titikAwal.y];

      while (antrean.length > 0) {
        const y = antrean.pop();
        const x = antrean.pop();

        if (x < 0 || x >= width || y < 0 || y >= height) continue;

        const posisi = y * width + x;
        if (sudahDicek[posisi]) continue;

        const idx = posisi * 4;
        if (!this.pikselMirip(piksel, idx, warnaLama)) continue;

        sudahDicek[posisi] = 1;
        piksel[idx] = warnaBaru[0];
        piksel[idx + 1] = warnaBaru[1];
        piksel[idx + 2] = warnaBaru[2];
        piksel[idx + 3] = warnaBaru[3];

        // Cek tetangga atas, bawah, kiri, kanan
        antrean.push(x + 1, y, x - 1, y, x, y + 1, x, y - 1);
      }

      ctx.putImageData(gambarData, 0, 0);
      this.simpanKeUndo();
    },

    startDraw(event) {
      const kanvas = this.$refs.canvasRef;
      if (!kanvas) return;

      const titik = this.getCanvasPos(event);

      // Kalau pilih alat fill, langsung warnai area lalu selesai
      if (this.tool === "fill") {
        this.fillArea(titik);
        return;
      }

      if (event.pointerId !== undefined) {
        kanvas.setPointerCapture(event.pointerId);
      }

      this.isDrawing = true;
      this.titikSebelumIni = titik;

      // Gambar titik awal biar klik saja juga kelihatan hasilnya
      this.drawMove(event);
    },

    drawMove(event) {
      if (!this.isDrawing || !this.titikSebelumIni) return;

      const kanvas = this.$refs.canvasRef;
      const ctx = kanvas.getContext("2d", { willReadFrequently: true });
      const titikSekarang = this.getCanvasPos(event);

      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = this.brushSize;
      ctx.strokeStyle = this.tool === "eraser" ? this.canvasConfig.bgColor : this.brushColor;

      ctx.beginPath();
      ctx.moveTo(this.titikSebelumIni.x, this.titikSebelumIni.y);
      ctx.lineTo(titikSekarang.x, titikSekarang.y);
      ctx.stroke();
      ctx.restore();

      this.titikSebelumIni = titikSekarang;
    },

    stopDraw(event) {
      if (!this.isDrawing) return;

      this.isDrawing = false;
      this.titikSebelumIni = null;

      const kanvas = this.$refs.canvasRef;
      if (kanvas && event.pointerId !== undefined && kanvas.hasPointerCapture(event.pointerId)) {
        kanvas.releasePointerCapture(event.pointerId);
      }

      this.simpanKeUndo();
    },

    // 5. Bersihkan kanvas dan pindah langkah
    clearCanvas() {
      this.savedCanvasSnapshot = null;
      this.undoStack = [];
      this.redoStack = [];
      this.initCanvas();
    },

    finishDrawing() {
      const kanvas = this.$refs.canvasRef;
      if (!kanvas) return;

      const dataGambar = kanvas.toDataURL("image/png");
      this.savedCanvasSnapshot = dataGambar;
      this.newArtwork.imageUrl = dataGambar;
      this.createStep = "details";
    },

    async backFromDetails() {
      if (this.fromCanvas) {
        this.createStep = "draw";
        await Vue.nextTick();
        this.initCanvas();
      } else {
        this.createStep = "setup";
      }
    }
  }
};