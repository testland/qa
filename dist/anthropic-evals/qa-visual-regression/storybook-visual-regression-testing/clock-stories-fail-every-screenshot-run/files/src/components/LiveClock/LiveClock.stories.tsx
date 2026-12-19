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
