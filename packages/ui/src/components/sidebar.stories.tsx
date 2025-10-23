import type { Meta, StoryObj } from '@storybook/react';
import { Sidebar, SidebarNav } from './sidebar';
import { Home } from 'lucide-react';

const meta: Meta<typeof Sidebar> = {
  title: 'Components/Sidebar',
  component: Sidebar,
};

export default meta;
type Story = StoryObj<typeof Sidebar>;

export const Basic: Story = {
  render: () => (
    <div style={{ display: 'flex', height: 400 }}>
      <Sidebar isOpen>
        <SidebarNav
          items={[
            { title: 'Home', href: '#', icon: Home, isActive: true },
            { title: 'Leads', href: '#', icon: Home },
          ]}
        />
      </Sidebar>
    </div>
  ),
};

