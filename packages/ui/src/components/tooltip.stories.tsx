import type { Meta, StoryObj } from '@storybook/react';
import { Button } from './button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './tooltip';

const meta: Meta<typeof Tooltip> = {
  title: 'UI/Tooltip',
  component: Tooltip,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="outline">Hover me</Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>This is a tooltip</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  ),
};

export const WithSidePlacement: Story = {
  render: () => (
    <TooltipProvider>
      <div className="flex space-x-4">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="outline">Right</Button>
          </TooltipTrigger>
          <TooltipContent side="right">
            <p>Tooltip on right</p>
          </TooltipContent>
        </Tooltip>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="outline">Left</Button>
          </TooltipTrigger>
          <TooltipContent side="left">
            <p>Tooltip on left</p>
          </TooltipContent>
        </Tooltip>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="outline">Top</Button>
          </TooltipTrigger>
          <TooltipContent side="top">
            <p>Tooltip on top</p>
          </TooltipContent>
        </Tooltip>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="outline">Bottom</Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            <p>Tooltip on bottom</p>
          </TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>
  ),
};

export const SidebarStyleTooltip: Story = {
  render: () => (
    <TooltipProvider delayDuration={300}>
      <div className="flex space-x-4">
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-accent text-accent-foreground cursor-pointer">
              📊
            </div>
          </TooltipTrigger>
          <TooltipContent 
            side="right" 
            sideOffset={8}
            className="bg-popover text-popover-foreground border shadow-md"
          >
            <p className="font-medium">Dashboard</p>
          </TooltipContent>
        </Tooltip>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex items-center justify-center w-12 h-12 rounded-lg hover:bg-accent hover:text-accent-foreground cursor-pointer transition-colors">
              ⚙️
            </div>
          </TooltipTrigger>
          <TooltipContent 
            side="right" 
            sideOffset={8}
            className="bg-popover text-popover-foreground border shadow-md"
          >
            <p className="font-medium">Settings</p>
          </TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>
  ),
};
