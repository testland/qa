# Mobile story screenshots come out with the desktop layout

## Problem Description

Our design system takes a screenshot of every story in the Storybook test run.
Stories can ask for a narrower screenshot with a `screenshotViewport`
parameter, which `.storybook/test-runner.ts` turns into a viewport size.

It half works. Components whose layout is pure CSS (the card grid) look right
in their 375 px screenshots. But:

- `SiteNav` / Mobile fails its play function in the test run ("Unable to find
  role button with name Menu"), even though it works when you open the story
  in Storybook and pick the mobile viewport.
- `PricingTable` / Mobile was recorded as a baseline showing the three-column
  desktop table squeezed into 375 px, and nobody noticed for a month.
- Since the Mobile story was added to `SiteNav`, the `WithBadge` story that
  runs after it in the same file has been coming out 375 px wide.

`SiteNav` and `PricingTable` belong to the app-shell team. They pick their
layout once when they mount, on purpose, and that is not changing.

## Output Specification

- Fix the Storybook test setup so that each story is rendered, played and
  screenshotted at the width it asks for, and every other story at the default
  desktop size. Do not change the components.
- Write `docs/story-viewports.md`: why the CSS-only components looked right
  while these did not, what you changed, and what has to happen to the
  existing mobile baselines.

## Input Files

Extract the following files before beginning.

=============== FILE: .storybook/test-runner.ts ===============
import { TestRunnerConfig, getStoryContext, waitForPageReady } from '@storybook/test-runner';
import { toMatchImageSnapshot } from 'jest-image-snapshot';

const customSnapshotsDir = `${process.cwd()}/__snapshots__`;
const WIDTHS: Record<string, number> = { mobile: 375, tablet: 768 };

const config: TestRunnerConfig = {
  setup() {
    expect.extend({ toMatchImageSnapshot });
  },
  async postVisit(page, context) {
    const story = await getStoryContext(page, context);
    const target = story.parameters?.screenshotViewport as string | undefined;
    if (target) {
      await page.setViewportSize({ width: WIDTHS[target], height: 800 });
    }
    await waitForPageReady(page);
    const image = await page.screenshot();
    expect(image).toMatchImageSnapshot({
      customSnapshotsDir,
      customSnapshotIdentifier: context.id,
    });
  },
};
export default config;

=============== FILE: src/shell/SiteNav.tsx ===============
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

=============== FILE: src/shell/SiteNav.stories.tsx ===============
import type { Meta, StoryObj } from '@storybook/react';
import { expect, userEvent, within } from '@storybook/test';
import { SiteNav } from './SiteNav';

const links = [
  { href: '/', label: 'Home' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/docs', label: 'Docs' },
];

const meta: Meta<typeof SiteNav> = { title: 'Shell/SiteNav', component: SiteNav, args: { links } };
export default meta;
type Story = StoryObj<typeof SiteNav>;

export const Desktop: Story = {};

export const Mobile: Story = {
  parameters: { screenshotViewport: 'mobile' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Menu' }));
    await expect(canvas.getByRole('link', { name: 'Pricing' })).toBeVisible();
  },
};

export const WithBadge: Story = { args: { badge: 3 } };

=============== FILE: src/billing/PricingTable.tsx ===============
import { useState } from 'react';

export function PricingTable({ plans }: PricingTableProps) {
  const [columns] = useState(() => (window.innerWidth < 768 ? 1 : plans.length));
  return (
    <div className="pricing" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
      {plans.map((p) => <PlanCard key={p.id} plan={p} />)}
    </div>
  );
}

=============== FILE: src/billing/PricingTable.stories.tsx ===============
import type { Meta, StoryObj } from '@storybook/react';
import { PricingTable } from './PricingTable';
import { plans } from './fixtures';

const meta: Meta<typeof PricingTable> = { title: 'Billing/PricingTable', component: PricingTable, args: { plans } };
export default meta;
type Story = StoryObj<typeof PricingTable>;

export const Desktop: Story = {};
export const Mobile: Story = { parameters: { screenshotViewport: 'mobile' } };

=============== FILE: src/layout/CardGrid.css ===============
.card-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
@media (max-width: 767px) {
  .card-grid { grid-template-columns: 1fr; }
}
