---
name: new-feature
description: Scaffold a new feature module with all required files
---

Create a new feature module named $ARGUMENTS.

Steps:
1. Read an existing feature (e.g., `apps/mobile/features/gratitude/`) to understand structure
2. Create directory `apps/mobile/features/$ARGUMENTS/` with subdirectories:
   - `components/`
   - `hooks/`
   - `stores/`
   - `services/`
3. Create Zustand store at `stores/${name}Store.ts`
4. Add TypeScript types to `packages/shared-types/src/index.ts`
5. If the feature needs DB tables, add schema to `packages/db/src/schema/index.ts`
6. Run `pnpm exec tsc --noEmit` to verify zero errors
7. Run `pnpm exec oxlint` to verify zero warnings
