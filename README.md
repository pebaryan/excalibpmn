# ExcaliBPMN Viewer

A BPMN file viewer with a hand-drawn/sketch visual style inspired by Excalidraw.

## Run

```bash
npm install
npm run dev
```

Open the local Vite URL (usually `http://localhost:5173`).

## Features

- Load `.bpmn` or `.xml` via file picker
- Drag-and-drop BPMN files
- Auto-load bundled sample (`assets/sample.bpmn`)
- Sketch rendering pass using `roughjs` on top of `bpmn-js`
- Responsive layout for desktop/mobile

## Customize the style

- Sketch renderer options: `src/main.js`
  - `roughness`, `bowing`, `hachureGap`, `strokeWidth`
- UI and paper look: `src/styles.css`
  - color palette and background texture in `:root` and `body`

## Notes

This is a viewer, not an editor. It preserves BPMN layout from the input file and redraws it with a rough, hand-drawn aesthetic.
