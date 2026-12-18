# Frontend · Gestión de hoteles

Aplicación web en **React 19 + TypeScript + Vite** que consume la API del backend. Se ejecuta en http://localhost:5173.

La guía completa de instalación, la arquitectura y las decisiones están en el [README principal](../README.md).

## Puesta en marcha rápida

```bash
cp .env.example .env   # VITE_API_URL=https://decameron-api.ddev.site/api
npm install
npm run dev
```

Requiere Node.js 22 (o 20.19+) y el backend encendido. `npm run build` falla si falta `VITE_API_URL`.

En producción se publica en Vercel con la configuración de [`vercel.json`](vercel.json) (build y rewrite de SPA). Ver [Despliegue](../README.md#despliegue).

## Comandos

```bash
npm run dev         # servidor de desarrollo
npm test            # tests con Vitest (API simulada con MSW)
npm run test:watch  # tests en modo observación
npm run lint        # ESLint
npm run build       # compila TypeScript y genera dist/
```

## Dónde está cada cosa

| Carpeta | Contenido |
|---|---|
| `src/api/` | Capa tipada de acceso a la API: los componentes no hacen `fetch` directo |
| `src/queries/` | Hooks de TanStack Query (caché, mutaciones e invalidación) |
| `src/schemas/` | Validaciones con Zod (las mismas reglas que el backend) |
| `src/features/` | Formularios y tablas de hoteles y habitaciones |
| `src/pages/` | Pantallas, una por ruta |
| `src/components/` | Componentes de interfaz reutilizables, layout y avisos |
| `src/lib/`, `src/hooks/` | Utilidades |
| `src/test/` | API simulada con MSW, datos de prueba y utilidades de render |

Stack: React Router, TanStack Query, React Hook Form + Zod, Tailwind CSS y Vitest + Testing Library.
