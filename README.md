# hola danielle

“Te guardé unos tonos de azul aquí”. Experiencia web inmersiva construida con Next.js, React y TypeScript. El video submarino ocupa toda la ventana y se complementa con luz, niebla, partículas Canvas y una interfaz contemplativa mínima.

## Desarrollo local

```bash
npm install
npm run dev
```

La aplicación queda disponible en `http://localhost:3000`.

## Validación

```bash
npm run typecheck
npm run lint
npm run build
```

## Video

El archivo original está integrado sin conversión en `public/videos/ocean.mp4` y se sirve desde `/videos/ocean.mp4`.

La reproducción usa dos elementos de video para suavizar el cambio de fin a inicio. El loop nativo permanece activo como respaldo cuando el crossfade no puede iniciarse. El sonido original comienza silenciado y se activa únicamente al pulsar “escuchar el mar”.
