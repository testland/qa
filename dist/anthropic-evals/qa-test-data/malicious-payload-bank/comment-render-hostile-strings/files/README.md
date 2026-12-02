# teamspace-web

Server-rendered activity feed for Teamspace workspaces.

- `src/render.js` turns one comment into the HTML fragment the feed shows.
  The same fragment goes into the daily digest email.
- `seed/sample-workspace.json` is the sample content every new workspace
  starts with. `scripts/provision-workspace.js` copies it into the workspace
  at signup, in every environment including production, so a new customer's
  first screen is not empty.
- `test/` runs with `npm test`.
