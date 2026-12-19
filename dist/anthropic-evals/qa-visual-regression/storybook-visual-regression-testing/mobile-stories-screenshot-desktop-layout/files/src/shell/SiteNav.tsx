import { useState } from 'react';
import { HamburgerNav } from './HamburgerNav';
import { InlineNav } from './InlineNav';

export function SiteNav({ links, badge }: SiteNavProps) {
  // Layout is decided once at mount; devices do not change class mid-session.
  const [compact] = useState(() => window.matchMedia('(max-width: 767px)').matches);
  return compact
    ? <HamburgerNav links={links} badge={badge} />
    : <InlineNav links={links} badge={badge} />;
}
