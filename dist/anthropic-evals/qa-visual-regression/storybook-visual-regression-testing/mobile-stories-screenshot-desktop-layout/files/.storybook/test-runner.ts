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
