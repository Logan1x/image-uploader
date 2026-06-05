# Image Uploader

A simple local network image uploader. Upload images from one laptop to another over your LAN.

![Screenshot](screenshot.png)

## Features

- **Drag & drop** images onto the drop zone
- **Click to select** a file from your system
- **Clipboard paste** — `Ctrl+V` / `Cmd+V` to paste screenshots or copied images
- **Copy image** to clipboard for pasting elsewhere
- **Copy file path** for use in scripts or terminals
- **Delete** images directly from the UI
- UUID-based filenames — no overwrites, ever
- Serves on `0.0.0.0` so it's reachable from any device on your LAN

## Quick Start

```bash
pnpm install
pnpm start
```

Server runs at `http://0.0.0.0:3000`

## API

### `POST /upload`

Upload an image. Returns saved path, filename, original name, and size.

```bash
curl -X POST http://localhost:3000/upload -F "image=@photo.jpg"
```

Response:
```json
{
  "path": "/home/user/saved-images/a1b2c3d4-...jpg",
  "filename": "a1b2c3d4-....jpg",
  "originalname": "photo.jpg",
  "size": 123456
}
```

### `GET /api/images`

List all saved images (newest first).

### `DELETE /api/images/:filename`

Delete an image by filename.

## Configuration

| Env Var | Default | Description |
|---------|---------|-------------|
| `PORT` | `3000` | Server port |
| `SAVE_DIR` | `../saved-images` | Where images are saved |

## Tech

- Node.js + Express
- Multer for file uploads
- Vanilla HTML/CSS/JS frontend
