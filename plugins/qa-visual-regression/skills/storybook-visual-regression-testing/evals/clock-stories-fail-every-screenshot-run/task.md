# Clock stories fail the screenshot run on every PR

## Problem Description

Our Storybook test run renders every story, runs its play function, and then
compares a screenshot against a committed baseline (`.storybook/test-runner.ts`).
Three stories fail the comparison on every single PR because they show the
current time: `LiveClock` (two stories) and `SessionTimer`. People have got
into the habit of re-recording all baselines to get past it, which is how a
real Button regression slipped through last week.

The play functions on those stories are worth keeping: they check the timer
role and accessible names, and they have caught bugs before.

I want story authors to be able to mark a story as "render and test it, but do
not compare a screenshot", and I want it used on these three. More stories like
this are coming (a stock ticker, a "last seen" badge), and the people writing
them should not have to edit the runner setup to opt out.

## Output Specification

- Implement the opt-out and apply it to the three stories.
- Keep the comparison for every other story exactly as it behaves today, with
  its existing baselines.
- Write `docs/visual-opt-out.md`: a short note for story authors on how to opt
  a story out and when they should.

## Input Files

Extract the following files before beginning.

=============== FILE: .storybook/test-runner.ts ===============
import { TestRunnerConfig, waitForPageReady } from '@storybook/test-runner';
import { toMatchImageSnapshot } from 'jest-image-snapshot';

const customSnapshotsDir = `${process.cwd()}/__snapshots__`;

const config: TestRunnerConfig = {
  setup() {
    expect.extend({ toMatchImageSnapshot });
  },
  async postVisit(page, context) {
    await waitForPageReady(page);
    const image = await page.screenshot();
    expect(image).toMatchImageSnapshot({
      customSnapshotsDir,
      customSnapshotIdentifier: context.id,
    });
  },
};
export default config;

=============== FILE: src/components/LiveClock/LiveClock.stories.tsx ===============
import type { Meta, StoryObj } from '@storybook/react';
import { expect, within } from '@storybook/test';
import { LiveClock } from './LiveClock';

const meta: Meta<typeof LiveClock> = {
  title: 'Widgets/LiveClock',
  component: LiveClock,
};
export default meta;
type Story = StoryObj<typeof LiveClock>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('timer', { name: 'Current time' })).toBeInTheDocument();
  },
};

export const WithSeconds: Story = {
  args: { showSeconds: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('timer')).toHaveTextContent(/\d{2}:\d{2}:\d{2}/);
  },
};

=============== FILE: src/components/SessionTimer/SessionTimer.stories.tsx ===============
import type { Meta, StoryObj } from '@storybook/react';
import { expect, within } from '@storybook/test';
import { SessionTimer } from './SessionTimer';

const meta: Meta<typeof SessionTimer> = {
  title: 'Widgets/SessionTimer',
  component: SessionTimer,
};
export default meta;
type Story = StoryObj<typeof SessionTimer>;

export const Default: Story = {
  args: { startedAt: new Date(Date.now() - 95_000) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('timer', { name: 'Session length' })).toBeInTheDocument();
  },
};

=============== FILE: src/components/Button/Button.stories.tsx ===============
import type { Meta, StoryObj } from '@storybook/react';
import { Button } from './Button';

const meta: Meta<typeof Button> = { title: 'Atoms/Button', component: Button };
export default meta;
type Story = StoryObj<typeof Button>;

export const Primary: Story = { args: { variant: 'primary', children: 'Save' } };
export const Destructive: Story = { args: { variant: 'destructive', children: 'Delete' } };

=============== FILE: docs/last-ci-run.txt ===============
Test Suites: 3 failed, 61 passed, 64 total
Tests:       3 failed, 211 passed, 214 total

  ● Widgets/LiveClock › Default › play-test
    Expected image to match or be a close match to snapshot but was 0.42% different
  ● Widgets/LiveClock › With Seconds › play-test
    Expected image to match or be a close match to snapshot but was 0.61% different
  ● Widgets/SessionTimer › Default › play-test
    Expected image to match or be a close match to snapshot but was 0.18% different

$ ls __snapshots__ | head -5
atoms-button--destructive-snap.png
atoms-button--primary-snap.png
widgets-liveclock--default-snap.png
widgets-liveclock--with-seconds-snap.png
widgets-sessiontimer--default-snap.png
