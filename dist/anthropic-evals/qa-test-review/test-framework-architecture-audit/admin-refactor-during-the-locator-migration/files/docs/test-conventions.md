# Test conventions

1. Locate elements by role and accessible name (`getByRole`, `getByLabel`).
2. Page objects extend `BasePage` directly. Pages behind sign-in extend
   `AuthedPage`, which extends `BasePage` and owns the session header. That
   one extra level was agreed in the October design review and is the only
   one allowed.
3. Spec files end in `.spec.ts`.
