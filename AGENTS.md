# AGENTS.md · hyvento-feria

Guía para cualquier agente (Claude Code, Codex, Cursor, Copilot…) y para personas que trabajen en este repositorio. Idioma del repositorio: **español** (interfaz, documentación, commits). Identificadores y comentarios de código en inglés.

## Propósito

Sitio de Hyvento con dos mundos:

- **Landing** (`/`): portada grabada, vitrina animada del constructor (solo muestra, sin controles), pitch (`/?pitch`) y hojas para imprimir (`/?imprimir`).
- **Constructor de ideas de software** (`/app`): sin IA. La persona entra con una cuenta verificada (Google o correo y contraseña), elige web, escritorio o móvil, arma pantallas con una biblioteca de componentes, ajusta paleta, letra y esquinas, describe lo que no encuentra en un bloque «Personalizado» y envía el resumen a Hyvento por WhatsApp. Los proyectos se guardan en Supabase.

El plan de construcción vive en `.wigi/plan/` (ignorado por git); el estado del trabajo, en `HANDOFF.md`.

## Perfil del proyecto

Generado desde `wigi.json`.

| Campo | Valor |
|---|---|
| Tipo | front-web (React + Vite) |
| Lenguaje | TypeScript |
| Runtime | Node 24 (`.nvmrc`) |
| Gestor | npm |
| Idioma | es |
| Estilos | Tailwind v4 + variables CSS (`--s-*`, en `src/index.css`) |
| Capas | shared → domain → data → ui → app |
| Regla de dependencia | `src/test/boundaries.test.ts` (Vitest) |
| Lógica de negocio | `src/features/*/domain` |
| Ramas | integración `dev`, producción `main` |
| Ámbitos de commit | `repo`, `landing`, `rutas`, `acceso`, `proyectos`, `catalogo`, `constructor`, `bd` |

## Comandos

| Qué | Comando |
|---|---|
| Instalar | `npm ci` |
| Desarrollo | `npm run dev` (puerto 5173) |
| Lint | `npm run lint` (oxlint) |
| Tipos | `npx tsc -b` |
| Pruebas unitarias | `npm test` (Vitest + jsdom, sin Docker) |
| Compilar | `npm run build` |
| Verificar todo | `npm run verify` (lint + test + build) |
| Supabase local | `npm run db:start` · `npm run db:stop` · `npm run db:reset` (Docker encendido) |
| Pruebas de base de datos | `npm run test:db` (pgTAP, Docker) |
| Pruebas de integración | `npm run test:int` (Docker, tras `npm run db:start`) |

## Arquitectura

```
src/
  main.tsx  routes.tsx         arranque y rutas (landing | app, carga diferida)
  app/                         raíz de composición de la app (AppRoot)
  components/  lib/            landing heredada
  shared/lib  shared/ui        utilidades puras y piezas compartidas
  features/
    auth/      domain · data · ui
    projects/  domain · data · ui
    catalog/   registro de componentes (un archivo por componente)
    builder/   editor: marcos, lienzo, biblioteca, inspector, arrastre, guardado
supabase/                      configuración local, migraciones, plantillas, pruebas
```

Regla de dependencia, de dentro hacia fuera: `shared` ← `domain` ← `data` ← `ui`; `app` compone.

- `domain` es TypeScript puro: sin React, sin Supabase, sin DOM.
- `data` implementa los puertos de `domain`. `ui` solo conoce puertos.
- Entre funcionalidades: `builder` → `catalog`, `projects`, `auth`; `projects` → `auth`; `catalog` → tipos de `projects/domain`. Nunca al revés.
- Lo nuevo puede importar de la landing **solo** `components/Art.tsx`, `components/Logos.tsx` y `lib/config.ts`. **Nunca `lib/scroll.ts`** (enciende Lenis al importarse).
- La landing puede importar de lo nuevo solo `shared/ui` y, con carga diferida, `builder/ScreenView` y `builder/samples`.
- Entre landing y app se navega con `<a href>` (recarga de documento).

Lo verifica una sola prueba: `src/test/boundaries.test.ts`.

## Convenciones

- Conventional Commits en español: `tipo(ámbito): descripción en imperativo, minúscula, sin punto`. Sin `Co-Authored-By` ni atribución a IA.
- TypeScript con `erasableSyntaxOnly` (sin `enum` ni propiedades de parámetro), `verbatimModuleSyntax` (`import type`) y `noUnusedLocals`.
- Literales de dominio en español (`'movil'`, `'web.hero'`).
- Un componente del catálogo es un archivo en `src/features/catalog/components/<plataforma>/`; usa el kit y solo variables `--s-*`.

## Reglas de la pila

1. Una ola nunca cruza un PR y el orden de los PR es el de las olas; cada PR parte de la punta del anterior.
2. Preparar en paralelo, integrar en serie, en orden de id.
3. Cada tarea pasa sus compuertas sobre su base y otra vez tras integrarse.
4. Una tarea depende solo de tareas de olas anteriores o de las previas en una ola en serie.
5. En una ola paralela ninguna tarea comparte archivos con otra.
6. Las compuertas H1 y H2 detienen las olas siguientes.
7. Antes de cada `push`, un commit `docs(repo)` actualiza `HANDOFF.md`.

## Qué no tocar

- Importar `src/lib/scroll.ts`, `three` o `lenis` desde `src/features`, `src/shared` o `src/app`.
- Importar `shared/lib/env` o `shared/lib/supabase` desde la landing.
- `dangerouslySetInnerHTML` en `src/features`, `src/shared` o `src/app`.
- Importar `@supabase/supabase-js` fuera de `src/shared/lib/supabase.ts` y `src/features/*/data`.
- Llevar texto del usuario a `href`, `src`, `style`, `class` o HTML.
- Colores literales en componentes del catálogo: solo variables `--s-*`.
- Controles reales en componentes del catálogo (`button`, `a`, `input`, `select`, `textarea`, `contenteditable`, `tabindex`): son maquetas.
- Controles editables en la landing.
- Guardar contraseñas en `localStorage` o `sessionStorage`, también en el adaptador de memoria.
- Mover o renombrar archivos de `src/components` y `src/lib`.
- Tocar `package.json` o `package-lock.json` salvo en un commit `build(repo)` propio con el motivo escrito.
- Aplicar la configuración local de Supabase sobre un proyecto alojado, crear recursos en la nube o hacer `push` sin que Juan lo pida.
- Commitear secretos o `.env*` (solo `.env.example`).

## Supabase local

- **Configuración:** `supabase/config.jsonc` (el formato que genera `npx supabase init` de la 3.5.0; no se convierte a TOML). Plantillas de correo en `supabase/templates/`.
- **Puertos:** API `54321`, base de datos `54322`, Mailpit `54324`. En Windows, WinNAT puede reservarlos (`netsh interface ipv4 show excludedportrange protocol=tcp`); ver «Deuda conocida» en `HANDOFF.md`. Si se mueven en local, no se commitea y las pruebas de integración necesitan `MAILPIT_URL`.
- **Arranque:** Docker Desktop encendido y `npm run db:start`; imprime la URL y la clave publicable (`npx supabase status -o env` las vuelve a mostrar). Cópialas a `.env.local` como `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` (ver `.env.example`).
- **Correos:** no salen a internet; se leen en http://127.0.0.1:54324 (Mailpit).
- **Pruebas de integración** (`npm run test:int`): toman la URL y las claves de `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` y `SUPABASE_SECRET_KEY`, o de `npx supabase status -o env` si no están definidas.
- **Google en local** (desactivado por defecto): crea `supabase/.env` (ignorado por git) con `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET`, pon `"enabled": true` en `auth.external.google` de `supabase/config.jsonc` y reinicia con `npm run db:stop && npm run db:start`. No lo dejes habilitado en lo que se sube.
- **Límites ajustados para local:** `auth.rate_limit.email_sent` en 1000 y `max_frequency` de correo en 1 s, para poder reenviar correos en las pruebas.
