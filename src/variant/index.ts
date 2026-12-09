// The seam between shared code and a design. layout.tsx renders <Shell> and
// page.tsx renders <Home>; each variant branch points them at its own
// components and edits ./vocab.ts and ./meta.ts.
export { default as Shell } from './DefaultShell';
export { default as Home } from './DefaultHome';
export { variantMeta } from './meta';
