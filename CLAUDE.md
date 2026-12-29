# CLAUDE.md — OHC (OBS Holyrics Controller)

Controlador local do Holyrics com integração ao OBS Studio. Backend Node.js + TypeScript
(Express + Socket.IO) e frontend React 18 + Vite + Tailwind. Monorepo manual: `server/` e `client/`.

## Comandos

Não há scripts de `test` ou `lint` configurados neste repositório.

**Typecheck**
```bash
cd server && npm run check          # tsc --noEmit
cd client && npx tsc --noEmit
```

**Build**
```bash
cd server && npm run build          # tsc -> server/dist
cd client && npm run build          # tsc && vite build -> client/dist
```

**Desenvolvimento**
```bash
cd server && npm run dev            # ts-node src/index.ts (sem bandeja)
cd server && npm run launcher       # bandeja a partir de dist/
cd client && npm run dev            # Vite dev server
```

**Binários portáteis e release**
```bash
cd server && npm run build:bin      # gera build/ohc (Linux) e build/OHC.exe (Windows)
bash server/scripts/release.sh      # compila binários e publica no GitHub Releases
```

## Notas do repositório

- O build do client usa `outDir: ../server/public` no Vite; esses arquivos são embutidos no
  binário via `pkg` e estão versionados no git (rebuilds alteram `server/public/assets/*`).
- Modo portátil: `config/settings.json`, `data/` e `logs/` ficam ao lado do executável e são
  ignorados pelo git. Nunca commite esses arquivos.
- O token do Holyrics existe apenas no backend e nunca deve ser enviado ao frontend nem
  registrado em log em texto aberto.
- Entradas principais: `server/src/index.ts`, `server/src/launcher.ts`, `server/src/app.ts`.
- Sistema de overlays: `server/src/overlayService.ts` (cenas + elementos),
  `client/src/components/overlay/` (canvas, elementos e design) e as páginas
  `client/src/pages/OverlayScreen.tsx` (`/overlays`) e `OverlayDock.tsx`
  (`/overlaydock`). Persistência em `data/overlays.json`; a migração dos
  presets antigos de lower third lê `data/lower-thirds.json` (preservado).
- `docs/` é o site de download/tutorial (GitHub Pages). README, CHANGELOG e docs são em pt-BR.
- `.claude/` contém a configuração local do ECC e está no `.gitignore`.
