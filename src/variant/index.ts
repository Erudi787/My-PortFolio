// The seam between shared code and a design. layout.tsx renders <Shell>; the
// page routes render the matching view below. Each variant branch points them
// at its own components and edits ./vocab.ts and ./meta.ts.
export { default as Shell } from './store/StoreShell';
export { default as Home } from './store3d/StoreHomeEntry';
// The video store plays every section on its TV (drawn by the shell from the
// address), so the section pages themselves render nothing.
export { default as Projects } from './cafe/SceneRoute';
export { default as About } from './cafe/SceneRoute';
export { default as Experience } from './cafe/SceneRoute';
export { default as Skills } from './cafe/SceneRoute';
export { default as Contact } from './cafe/SceneRoute';
export { default as ProjectPage } from './cafe/SceneRoute';
export { variantMeta } from './meta';
