// Describes the design currently wired into the app. A variant branch edits
// this file and ./index.ts, and little else in the shared code.
export const variantMeta = {
  id: 'videostore',
  label: 'Video store (2D illustrated)',
  // True when the shell owns data-theme through the scene state instead of next-themes.
  usesScene: true,
} as const;
