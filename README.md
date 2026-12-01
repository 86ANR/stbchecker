# STB/Portal Checker (Manual)

Web application ported from the Python PySide6 + VLC `stb_checker` desktop utility to React, TypeScript, Vite, and Tailwind CSS.

## Features

- Manual Portal & MAC connection validation (`01` valid, `02` blocked, `03` expired, `timeout` timeout error, other MACs not found)
- Persistent recent connection history in `localStorage` (up to 50 deduplicated entries, double-click or click to autofill)
- Category and content browser (`TV`, `Películas`, `Series`, `Favoritos`)
- Integrated HTML5 video player with Play, Pause, Stop, and Volume controls
- Timestamped auto-scrolling session log

## Run Locally

```bash
npm install
npm run dev
```