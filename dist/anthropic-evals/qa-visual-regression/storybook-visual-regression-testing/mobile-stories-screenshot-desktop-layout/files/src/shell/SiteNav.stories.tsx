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
