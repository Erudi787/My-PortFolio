// The seam between shared code and a design. layout.tsx renders <Shell>; the
// page routes render the matching view below. Each variant branch points them
// at its own components and edits ./vocab.ts and ./meta.ts.
export { default as Shell } from './cafe/CafeShell';
export { default as Home } from './cafe3d/CafeHomeEntry';
export { default as Projects } from './cafe/CafeMenu';
export { default as About } from './cafe/CafeAbout';
export { default as Experience } from './cafe/CafeExperience';
export { default as Skills } from './cafe/CafeSkills';
export { variantMeta } from './meta';
