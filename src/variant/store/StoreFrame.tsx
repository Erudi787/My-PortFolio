'use client';

import { usePathname } from 'next/navigation';
import { servedAt } from './served';
import StoreCouch from './StoreCouch';
import StoreTopBar from './StoreTopBar';

// Home and the section pages are the couch in front of the TV. Anything else
// (the changelog, a missing page, the scene lab) is a plain page under the
// same top bar, with the footer.
export default function StoreFrame({ children, footer }: { children: React.ReactNode; footer: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === '/' || servedAt(pathname).section) {
    return (
      <>
        <StoreCouch />
        {children}
      </>
    );
  }
  return (
    <div className="min-h-dvh bg-[#2a1d16]">
      <div className="relative h-14">
        <StoreTopBar />
      </div>
      <main id="main-content" className="relative z-10 min-h-[60vh] bg-background text-foreground">
        {children}
      </main>
      {footer}
    </div>
  );
}
