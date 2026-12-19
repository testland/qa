import type { Meta, StoryObj } from '@storybook/react';
import { PricingTable } from './PricingTable';
import { plans } from './fixtures';

const meta: Meta<typeof PricingTable> = { title: 'Billing/PricingTable', component: PricingTable, args: { plans } };
export default meta;
type Story = StoryObj<typeof PricingTable>;

export const Desktop: Story = {};
export const Mobile: Story = { parameters: { screenshotViewport: 'mobile' } };
