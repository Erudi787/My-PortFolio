'use client';

import IntroGate from '@/scene-core/gate/IntroGate';

export default function CafeGate() {
  return (
    <IntroGate title="Turn the sign to Open" enterLabel="Come in" quietLabel="Come in quietly">
      <p className="text-muted-foreground">A window seat is free. Pick your weather once you sit down.</p>
    </IntroGate>
  );
}
