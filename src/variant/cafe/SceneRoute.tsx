// The section pages of the cafe (/about, /projects/<slug>, ...) are served on
// the table, which the shell draws from the address (see CafeTable). The page
// itself adds nothing: its route still sets the title and description.
// Props a page may pass (the project, on /projects/<slug>) are not needed.
export default function SceneRoute(_props: Record<string, unknown>) {
  return null;
}
