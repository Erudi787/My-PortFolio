// The seam between shared code and a design. layout.tsx renders <Shell>; the
// page routes render the matching view below. Each variant branch points them
// at its own components and edits ./vocab.ts and ./meta.ts.
export { default as Shell } from './DefaultShell';
export { default as Home } from './DefaultHome';
export { default as Projects } from './DefaultProjects';
export { default as About } from './DefaultAbout';
export { default as Experience } from './DefaultExperience';
export { default as Skills } from './DefaultSkills';
export { variantMeta } from './meta';
