# AGENT.md — aniVault_configurator

## Project Overview

**aniVault_configurator** is a Vue 3 + TypeScript + Vite 8 + Pinia single-page frontend that manages anime download configurations for the AniVault backend.

- Frontend dev server: `npm run dev` → http://localhost:5173
- Backend API (separate service, NOT part of this repo): `http://localhost:5247`
- OpenAPI spec: `http://localhost:5247/openapi/v1.json`
- Vite dev proxy: `/configuration/*` and `/login` are proxied to `http://localhost:5247` (see `vite.config.ts`).

## Commands

- `npm run dev` — start Vite dev server (port 5173).
- `npm run build` — production build (runs `type-check` + `build-only`).
- `npm run type-check` — `vue-tsc --build`.
- `npm run lint` — eslint + oxlint.
- `npm run format` — prettier.

All checks must pass after any change: `npx eslint .`, `npx vue-tsc --noEmit -p tsconfig.json`, `npx vite build`, `npx prettier --check <files>`.

## Architecture / Structure

- `src/main.ts` — app bootstrap (Vue + Pinia).
- `src/App.vue` — shell: header, auth gate (`v-if="!isAuthenticated"` → `LoginPage`, `v-else` → content), loads anime configurations on mount when authenticated, renders `AnimeConfigurationTable`, and hosts `UpdateAnimeConfigurationModal` when `editingItem` is set.
- `src/stores/auth.ts` — Pinia auth store; token kept in `localStorage` under key `anivault_token`; `setToken` / `clearToken` / `isAuthenticated`.
- `src/api/animeConfigurationApi.ts` — all backend calls:
  - `login(username, password)` → POST `/login?username=...&password=...` (returns token string).
  - `fetchAnimeConfigurations(token)` → GET `/configuration/getAnimeConfiguration` (Bearer JWT).
  - `fetchLibraryFolders(token, force)` → GET `/configuration/getLibraryFolders` (returns single `LibraryFolderDto`); **module-level cache with 5 min TTL** (`FOLDERS_CACHE_TTL_MS`); `force` bypasses cache.
  - `createLibraryFolder(token, folder: LibraryFolderDto)` → POST `/configuration/createLibraryFolder`.
  - `updateAnimeFolder(token, animeConfigurationId, relativePath)` → POST `/configuration/updateAnimeFolder` (body `{animeConfigurationId, relativePath}`; `relativePath` can be `null` to remove).
  - `updateAnimeConfiguration(token, request)` → POST `/configuration/updateAnimeConfiguration`.
  - `fetchFolderSeparator(token)` → GET `/configuration/getFolderSeparator` (returns the path separator char); **module-level cache per token** (single fetch per page load).
- `src/types/animeConfiguration.ts` — DTOs: `LibraryFolderDto { name: string; subFolders: LibraryFolderDto[] }`, `AnimeConfiguration`, `UpdateAnimeFolderRequest`, `UpdateAnimeConfigurationRequest`, `AnimeConfigurationResponse`.
- `src/components/LoginPage.vue` — login form (username/password, calls `login`, stores token via auth store, emits `success`).
- `src/components/AnimeConfigurationTable.vue` — accordion table of anime configurations (Windows-settings style):
  - Compressed row columns: expand chevron, ID, Anime Name, Anime Folder Relative Path, Auto Download (renamed from "Auto Download Enabled"), Creation Date, actions (Edit pencil icon button).
  - Clicking a row toggles an expandable details panel (second `<tr>` with `colspan`) showing: MyAnimeList ID, File Name Template, Season Number, Episodes Number Offset (rendered as a responsive grid via `details` computed).
  - Multiple rows can be expanded simultaneously; state kept in `expandedRows: ref<Set<string | number>>` keyed by `rowKey(item)` (`animeConfigurationId ?? animeName`).
  - Edit button uses `@click.stop` so it does not toggle expansion; row is keyboard accessible (`tabindex="0"`, Enter/Space via `onRowKeydown`, `aria-expanded`).
  - Chevron icon rotates 90° when expanded (`.expand-icon--open`).
- `src/components/UpdateAnimeConfigurationModal.vue` — edit modal:
  - Edits all fields except `animeConfigurationId` and `creationDateTime`.
  - Numeric-only inputs for MyAnimeList ID, Season Number, Episodes Number Offset (strip non-digits via input handlers).
  - Path removal: only via "Remove Path" button in the path section → sets `animeFolderRelativePath: null` and calls `updateAnimeConfiguration`.
  - Save → `buildRequest()` → `updateAnimeConfiguration` → emit `save`.
- `src/components/FolderTree.vue` — recursive folder tree (options API component):
  - Props: `folders: LibraryFolderDto[]`, `path: string`, `selectedPath: string | null`, `pendingPaths: string[]`, `folderSeparator: string | null`.
  - Emits: `select`, `create`.
  - State: `collapsed` (defaults to collapsed for all folders), `creatingPath`, `newFolderName`, `newFolderInput`.
  - `fullPath(folder)` builds full path using `folderSeparator` (fallback `'\\'`).
  - `isCollapsed` defaults to `true`; `toggle` flips state (only meaningful when `subFolders.length > 0`); arrow icon shown for all folders (childless folders get a static arrow).
  - `isPending(folder)` checks membership in `pendingPaths` → adds `folder-tree__item--pending` highlight class.
  - Create flow: `startCreate(folder)` sets `creatingPath`, expands parent (`collapsed[path] = false`), focuses input; `submitCreate` emits `create` with (parentPath, name).
  - Create button: folder-with-plus icon, `folder-tree__create` (2.25rem).
- `src/style.css` — design tokens via CSS vars (`--color-bg`, `--color-surface`, `--color-accent`, `--color-danger`, `--color-success`, `--radius`, etc.).

## Current Behaviour / Work Completed

- Login flow with JWT Bearer token; 404 on `/login` was due to missing route (no router is used; auth is handled via conditional rendering) — resolved by using `LoginPage` component instead of a dedicated route.
- Anime configuration table rendered from `/configuration/getAnimeConfiguration` response.
- Modern UI styling applied (dark theme, cards, gradients).
- Table cells adapt to content and viewport (wrapper with `overflow-x: auto`, `overflow-wrap: anywhere`).
- Rounded corner fix for table headers: `th:first-child { border-top-left-radius }`, `th:last-child { border-top-right-radius }` (added because a previous global `th { border-radius }` caused double-rounded corners).
- Edit modal: full entity update via `/configuration/updateAnimeConfiguration`; numeric-only constraints; path removal via null.
- Folder tree in modal:
  - Folders start collapsed; toggle arrows for expand/collapse (with guide lines via nested `ul`).
  - Selected folder highlighted (`folder-tree__item--selected`).
  - Pending created folders highlighted (`folder-tree__item--pending`) and immediately visible in tree.
  - New folder creation: inline input under parent (parent auto-expanded), Apply/Cancel buttons for pending creations; Apply triggers API calls; Cancel discards.
  - Multiple independent pending creations → one API call each (pending entries modeled as roots with subFolders).
- Folder cache: 5-minute TTL to avoid repeated `getLibraryFolders` calls.
- Table accordion (latest): compressed rows show only key columns (ID, Anime Name, Anime Folder Relative Path, Auto Download, Creation Date); remaining fields (MyAnimeList ID, File Name Template, Season Number, Episodes Number Offset) live in an expandable panel toggled by clicking the row; multiple rows can be expanded at once.
- Edit button is now an inline SVG pencil icon (2rem × 2rem flex-centered), matching the `FolderTree` icon pattern (`stroke="currentColor"`, `aria-label`, `title`, `aria-hidden`).
- ID column no longer wraps/shrinks: `white-space: nowrap` on `th:first-child, td:first-child` (the global `overflow-wrap: anywhere` on all cells was the cause); horizontal scroll handled by `.table-wrapper { overflow-x: auto }`.

## Conventions / Notes for Future Agents

- No Vue Router — view switching is done via auth state (`isAuthenticated`) and component conditionals in `App.vue`.
- All API calls go through `src/api/animeConfigurationApi.ts`; backend URL base from `VITE_API_BASE_URL` (default empty → same origin via Vite proxy).
- Paths are stored as relative paths using the folder separator returned by `fetchFolderSeparator` (cached, fetched once per page load); full paths built as `parent + separator + name`.
- When adding features, keep ESLint/Prettier/vue-tsc/vite build green.
