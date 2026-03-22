---
paths:
  - "**/*.test.{ts,tsx}"
  - "**/__tests__/**"
---

# Testing Rules

- Test files next to source: `Component.tsx` → `Component.test.tsx`
- Use `@testing-library/react-native` — never `enzyme` or manual renders
- Test behavior, not implementation details
- Mock native modules in `jest.setup.ts` (haptics, secure-store, sensors)
- Zustand stores: test actions and selectors, not internal state shape
- Utilities: pure function tests with edge cases
- Minimum coverage: 70% lines for features/, 90% for shared-utils/
- Name tests descriptively: `"should dismiss alarm when affirmation matches"`
