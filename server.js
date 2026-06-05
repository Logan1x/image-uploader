import express from "express";
import multer from "multer";
import path from "node:path";
import crypto from "node:crypto";
import fs from "node:fs";

const app = express();
const PORT = 3000;
const SAVE_DIR = "/home/home/peer-programming/saved-images";

fs.mkdirSync(SAVE_DIR, { recursive: true });

const MIME_EXT = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/gif": ".gif",
  "image/webp": ".webp",
  "image/bmp": ".bmp",
  "image/svg+xml": ".svg",
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, SAVE_DIR),
  filename: (req, file, cb) => {
    let ext = path.extname(file.originalname).toLowerCase();
    if (!ext) ext = MIME_EXT[file.mimetype] || ".png";
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"));
    }
  },
});

app.use(express.static("public"));
app.use("/images", (req, res, next) => {
  const filepath = path.join(SAVE_DIR, path.basename(req.url));
  if (fs.existsSync(filepath) && !path.extname(filepath)) {
    const buf = Buffer.alloc(4);
    const fd = fs.openSync(filepath, "r");
    fs.readSync(fd, buf, 0, 4, 0);
    fs.closeSync(fd);
    if (buf[0] === 0x89 && buf[1] === 0x50) res.setHeader("Content-Type", "image/png");
    else if (buf[0] === 0xff && buf[1] === 0xd8) res.setHeader("Content-Type", "image/jpeg");
    else if (buf[0] === 0x47 && buf[1] === 0x49) res.setHeader("Content-Type", "image/gif");
    else if (buf[0] === 0x52 && buf[1] === 0x49) res.setHeader("Content-Type", "image/webp");
  }
  next();
}, express.static(SAVE_DIR));

app.get("/api/images", (req, res) => {
  try {
    const files = fs.readdirSync(SAVE_DIR)
      .filter((f) => {
        if (/\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(f)) return true;
        const buf = Buffer.alloc(8);
        const fd = fs.openSync(path.join(SAVE_DIR, f), "r");
        fs.readSync(fd, buf, 0, 8, 0);
        fs.closeSync(fd);
        if (buf[0] === 0x89 && buf[1] === 0x50) return true; // PNG
        if (buf[0] === 0xff && buf[1] === 0xd8) return true; // JPEG
        if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46) return true; // GIF
        if (buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46) return true; // WEBP (RIFF)
        return false;
      })
      .map((f) => {
        const stat = fs.statSync(path.join(SAVE_DIR, f));
        return { filename: f, size: stat.size, modified: stat.mtime };
      })
      .sort((a, b) => new Date(b.modified) - new Date(a.modified));
    res.json(files);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.delete("/api/images/:filename", (req, res) => {
  const filename = path.basename(req.params.filename);
  const filepath = path.join(SAVE_DIR, filename);
  if (!fs.existsSync(filepath)) {
    return res.status(404).json({ error: "File not found" });
  }
  fs.unlinkSync(filepath);
  res.json({ ok: true });
});

app.post("/upload", upload.single("image"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No image uploaded" });
  }
  res.json({
    path: req.file.path,
    filename: req.file.filename,
    originalname: req.file.originalname,
    size: req.file.size,
  });
});

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: err.message });
  }
  if (err) {
    return res.status(500).json({ error: err.message });
  }
  next();
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Image uploader running at http://0.0.0.0:${PORT}`);
  console.log(`Saving images to: ${SAVE_DIR}`);
});
