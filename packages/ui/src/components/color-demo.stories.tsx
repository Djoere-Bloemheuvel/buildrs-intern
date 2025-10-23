import type { Meta, StoryObj } from '@storybook/react';
import { ColorDemo } from './color-demo';

const meta: Meta<typeof ColorDemo> = {
  title: 'Design System/Color Demo',
  component: ColorDemo,
  parameters: {
    layout: 'fullscreen',
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

export const LightMode: Story = {};

export const DarkMode: Story = {
  parameters: {
    backgrounds: { default: 'dark' },
  },
  decorators: [
    (Story) => (
      <div className="dark">
        <Story />
      </div>
    ),
  ],
};
