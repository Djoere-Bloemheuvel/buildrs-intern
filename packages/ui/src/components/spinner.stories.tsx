import type { Meta, StoryObj } from '@storybook/react';
import { Spinner } from './spinner';

const meta: Meta<typeof Spinner> = {
  title: 'UI/Spinner',
  component: Spinner,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    size: {
      control: { type: 'select' },
      options: ['sm', 'md', 'lg', 'xl'],
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Small: Story = {
  args: {
    size: 'sm',
  },
};

export const Medium: Story = {
  args: {
    size: 'md',
  },
};

export const Large: Story = {
  args: {
    size: 'lg',
  },
};

export const ExtraLarge: Story = {
  args: {
    size: 'xl',
  },
};

export const AllSizes: Story = {
  render: () => (
    <div className="flex items-center space-x-6">
      <div className="text-center space-y-2">
        <Spinner size="sm" />
        <p className="text-xs">Small</p>
      </div>
      <div className="text-center space-y-2">
        <Spinner size="md" />
        <p className="text-xs">Medium</p>
      </div>
      <div className="text-center space-y-2">
        <Spinner size="lg" />
        <p className="text-xs">Large</p>
      </div>
      <div className="text-center space-y-2">
        <Spinner size="xl" />
        <p className="text-xs">Extra Large</p>
      </div>
    </div>
  ),
};
