/* Generated from Figma. */

import React from 'react';
import { View } from 'react-native';
import type { Meta, StoryObj } from '@storybook/react';
import { Button } from './Button';

const parityReport = {
  score: 92,
  checkedAt: '2026-03-30T21:45:00Z',
  figmaNodeId: '1259:9171',
  notes:
    'All visual specs (colors, spacing, radius, typography) align with Figma. ' +
    'Figma "State" variant (Default/Hover/Pressed) mapped to active: pseudo-class, not exposed as prop. ' +
    'Figma "Disabled" appearance variant modeled as boolean disabled prop (standard RN pattern). ' +
    '"Show Icon Left/Right" booleans replaced with render-function iconLeft/iconRight props (React composition). ' +
    'Brand Primary and Primary are visually identical; both kept as aliases. ' +
    'accessibilityRole="button" set; no Figma accessibility annotations to compare.',
  discrepancies: [
    {
      property: 'backgroundColor',
      severity: 'info',
      description:
        'Parity tool reports mismatch: design=#1F2A34, code=var(--color-button-primary-bg). Token resolves to the same value.',
      reason: 'css-var-limitation',
    },
    {
      property: 'prop:appearance:Disabled',
      severity: 'info',
      description:
        'Figma models Disabled as an Appearance variant value. Code uses a boolean disabled prop instead (standard pattern).',
      reason: 'paradigm-difference',
    },
    {
      property: 'prop:State',
      severity: 'info',
      description:
        'Figma State variant (Default/Hover/Pressed) mapped to active: pseudo-class in UniWind. No state prop exposed.',
      reason: 'paradigm-difference',
    },
    {
      property: 'prop:Show Icon Left / Show Icon Right',
      severity: 'info',
      description:
        'Figma boolean toggles replaced with iconLeft/iconRight render-function props for React Native composition.',
      reason: 'paradigm-difference',
    },
  ],
  propsComparison: [
    { figma: 'Appearance', code: 'appearance', status: 'mapped' },
    { figma: 'Size', code: 'size', status: 'mapped' },
    { figma: 'Label#2898:0', code: 'label', status: 'mapped' },
    { figma: 'Disabled', code: 'disabled', status: 'mapped (variant → boolean)' },
    { figma: 'Show Icon Left#4994:0', code: 'iconLeft', status: 'mapped (boolean → render function)' },
    { figma: 'Show Icon Right#2896:0', code: 'iconRight', status: 'mapped (boolean → render function)' },
    { figma: 'State', code: 'active: pseudo-class', status: 'mapped (variant → CSS state)' },
    { figma: null, code: 'className', status: 'code-only (RN pattern)' },
  ],
  tokenAudit: [
    { token: 'color-button-primary-bg', class: 'bg-color-button-primary-bg', status: 'ok' },
    { token: 'color-button-primary-bg-hover', class: 'active:bg-color-button-primary-bg-hover', status: 'ok' },
    { token: 'color-button-primary-content', class: 'text-color-button-primary-content', status: 'ok' },
    { token: 'color-button-secondary-bg', class: 'bg-color-button-secondary-bg', status: 'ok' },
    { token: 'color-button-secondary-bg-hover', class: 'active:bg-color-button-secondary-bg-hover', status: 'ok' },
    { token: 'color-button-secondary-content', class: 'text-color-button-secondary-content', status: 'ok' },
    { token: 'color-button-secondary-stroke', class: 'border-color-button-secondary-stroke', status: 'ok' },
    { token: 'color-button-destructive-bg', class: 'bg-color-button-destructive-bg', status: 'ok' },
    { token: 'color-button-destructive-bg-hover', class: 'active:bg-color-button-destructive-bg-hover', status: 'ok' },
    { token: 'color-button-destructive-content', class: 'text-color-button-destructive-content', status: 'ok' },
    { token: 'color-base-bg-disabled', class: 'bg-color-base-bg-disabled', status: 'ok' },
    { token: 'color-base-content-disabled', class: 'text-color-base-content-disabled', status: 'ok' },
  ],
};

const meta: Meta<typeof Button> = {
  title: 'Components/Button',
  component: Button,
  parameters: {
    parityReport,
    design: {
      type: 'figma',
      url: 'https://www.figma.com/design/kvYBCGR8zCUcx9u1XHQPH6?node-id=1259:9171',
    },
  },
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
    <View className="gap-sizes-spacing-6 p-sizes-spacing-4">
      {(
        ['primary', 'brand-primary', 'secondary', 'ghost', 'destructive', 'destructive-ghost'] as const
      ).map((appearance) => (
        <View key={appearance} className="gap-sizes-spacing-3">
          <View className="flex-row gap-sizes-spacing-3 items-center">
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

export const SecondaryWithBorder: Story = {
  args: {
    label: 'Secondary',
    appearance: 'secondary',
    size: 'default',
  },
};

export const DestructiveGhost: Story = {
  args: {
    label: 'Delete',
    appearance: 'destructive-ghost',
    size: 'default',
  },
};

export const CustomClassName: Story = {
  args: {
    label: 'Custom styled',
    className: 'border-2 border-color-status-danger-500',
  },
};
