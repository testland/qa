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
