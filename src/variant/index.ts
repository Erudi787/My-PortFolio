// The seam between shared code and a design. layout.tsx renders <Shell>; each
// variant branch points Shell at its own component.
export { default as Shell } from './DefaultShell';
export { variantMeta } from './meta';
