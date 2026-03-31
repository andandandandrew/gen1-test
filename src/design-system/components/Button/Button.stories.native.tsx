/* Generated from Figma. Native on-device Storybook stories. */

import React from 'react';
import { View } from 'react-native';
import type { Meta, StoryObj } from '@storybook/react';
import { Button } from './Button';

const meta: Meta<typeof Button> = {
  title: 'Components/Button',
  component: Button,
};
export default meta;

type Story = StoryObj<typeof Button>;

const IconStub = ({ size, color }: { size: number; color: string }) => (
  <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }} />
);

export const Default: Story = {
  args: {
    label: 'Button',
    appearance: 'primary',
    size: 'large',
  },
};

export const AllVariants: Story = {
  render: () => (
    <View className="gap-6 p-4">
      {(
        ['primary', 'brand-primary', 'secondary', 'ghost', 'destructive', 'destructive-ghost'] as const
      ).map((appearance) => (
        <View key={appearance} className="gap-3">
          <View className="flex-row gap-3 items-center flex-wrap">
            {(['large', 'default', 'small'] as const).map((size) => (
              <Button
                key={`${appearance}-${size}`}
                appearance={appearance}
                size={size}
                label={appearance}
                iconLeft={IconStub}
                iconRight={IconStub}
              />
            ))}
          </View>
        </View>
      ))}
    </View>
  ),
};

export const Disabled: Story = {
  args: {
    label: 'Disabled',
    disabled: true,
    size: 'large',
  },
};

export const WithIcons: Story = {
  args: {
    label: 'With Icons',
    appearance: 'primary',
    size: 'large',
    iconLeft: IconStub,
    iconRight: IconStub,
  },
};
