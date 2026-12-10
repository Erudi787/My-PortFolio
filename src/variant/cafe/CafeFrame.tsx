'use client';

import { usePathname } from 'next/navigation';
import CafeTable, { servedAt } from './CafeTable';
import TopBar from './TopBar';

// Home and the section pages are the table by the window. Anything else (the
// changelog, a missing page, the scene lab) is a plain page under the same
// top bar, with the footer.
export default function CafeFrame({ children, footer }: { children: React.ReactNode; footer: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === '/' || servedAt(pathname).section) {
    return (
      <>
        <CafeTable />
        {children}
      </>
    );
  }
  return (
    <div className="cafe2d min-h-dvh">
      <div className="relative h-14">
        <TopBar />
      </div>
      <main id="main-content" className="relative z-10 min-h-[60vh] bg-background text-foreground">
        {children}
      </main>
      {footer}
    </div>
  );
}
