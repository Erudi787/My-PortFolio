import CafeShell from '../cafe/CafeShell';

// The hybrid design's shell: the cafe's, with the arch in the wall and the
// rental corner serving the projects (see CafeTable's `hybrid`).
export default function HybridShell({ children, modal }: { children: React.ReactNode; modal?: React.ReactNode }) {
  return (
    <CafeShell hybrid modal={modal}>
      {children}
    </CafeShell>
  );
}
