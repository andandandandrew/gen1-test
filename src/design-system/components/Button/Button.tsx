/* Generated from Figma. From Figma node 1259:9171. */

import React from 'react';
import { type PressableProps } from 'react-native';
import { Pressable, Text, View } from 'uniwind/components';
import { cva } from 'class-variance-authority';
import { cn } from '@ds/utils/cn';

const buttonVariants = cva(
  'flex-row items-center justify-center rounded-border-radius-rounded-lg',
  {
    variants: {
      appearance: {
        primary: 'bg-button-primary-bg active:bg-button-primary-bg-hover',
        'brand-primary': 'bg-button-primary-bg active:bg-button-primary-bg-hover',
        secondary:
          'border border-button-secondary-stroke bg-button-secondary-bg active:bg-button-secondary-bg-hover',
        ghost: 'bg-transparent active:bg-base-bg-3',
        destructive: 'bg-button-destructive-bg active:bg-button-destructive-bg-hover',
        'destructive-ghost': 'bg-transparent active:bg-status-danger-100',
      },
      size: {
        large: 'h-[48px] px-spacing-5 gap-spacing-2-5',
        default: 'h-[40px] px-spacing-4 gap-spacing-2-5',
        small: 'h-[32px] px-spacing-3 gap-spacing-2',
      },
    },
    defaultVariants: {
      appearance: 'primary',
      size: 'large',
    },
  }
);

const labelVariants = cva('font-medium', {
  variants: {
    appearance: {
      primary: 'text-button-primary-content',
      'brand-primary': 'text-button-primary-content',
      secondary: 'text-button-secondary-content',
      ghost: 'text-button-secondary-content',
      destructive: 'text-button-destructive-content',
      'destructive-ghost': 'text-button-destructive-bg',
    },
    size: {
      large: 'text-[16px] leading-[20px]',
      default: 'text-[16px] leading-[20px]',
      small: 'text-[14px] leading-[16px]',
    },
  },
  defaultVariants: {
    appearance: 'primary',
    size: 'large',
  },
});

type ButtonAppearance = 'primary' | 'brand-primary' | 'secondary' | 'ghost' | 'destructive' | 'destructive-ghost';
type ButtonSize = 'large' | 'default' | 'small';

export interface ButtonProps extends Omit<PressableProps, 'children'> {
  /** Visual style of the button */
  appearance?: ButtonAppearance;
  /** Size variant */
  size?: ButtonSize;
  /** Button label text */
  label?: string;
  /** Whether the button is disabled */
  disabled?: boolean;
  /** Icon rendered before the label */
  iconLeft?: (props: { size: number; color: string }) => React.ReactNode;
  /** Icon rendered after the label */
  iconRight?: (props: { size: number; color: string }) => React.ReactNode;
  /** Additional className for style overrides */
  className?: string;
}

const iconSizeMap: Record<ButtonSize, number> = {
  large: 16,
  default: 16,
  small: 14,
};

function getIconColor(appearance: ButtonAppearance, disabled: boolean): string {
  if (disabled) return 'var(--color-base-content-disabled)';
  switch (appearance) {
    case 'primary':
    case 'brand-primary':
      return 'var(--color-button-primary-content)';
    case 'secondary':
    case 'ghost':
      return 'var(--color-button-secondary-content)';
    case 'destructive':
      return 'var(--color-button-destructive-content)';
    case 'destructive-ghost':
      return 'var(--color-button-destructive-bg)';
    default:
      return 'var(--color-button-primary-content)';
  }
}

export function Button({
  appearance = 'primary',
  size = 'large',
  label = 'Label',
  disabled = false,
  iconLeft,
  iconRight,
  className,
  ...pressableProps
}: ButtonProps) {
  const iconSize = iconSizeMap[size];

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      className={cn(
        buttonVariants({ appearance: disabled ? undefined : appearance, size }),
        disabled && 'bg-base-bg-disabled',
        className
      )}
      {...pressableProps}
    >
      {iconLeft && (
        <View className="items-center justify-center">
          {iconLeft({ size: iconSize, color: getIconColor(appearance, disabled) })}
        </View>
      )}
      <Text
        className={cn(
          labelVariants({
            appearance: disabled ? undefined : appearance,
            size,
          }),
          disabled && 'text-base-content-disabled'
        )}
      >
        {label}
      </Text>
      {iconRight && (
        <View className="items-center justify-center">
          {iconRight({ size: iconSize, color: getIconColor(appearance, disabled) })}
        </View>
      )}
    </Pressable>
  );
}

export default Button;
