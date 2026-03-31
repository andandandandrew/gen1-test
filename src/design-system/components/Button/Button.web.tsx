/* Web preview of Button — mirrors Button.tsx token usage for Storybook verification. */

import React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '@ds/utils/cn';

const buttonVariants = cva(
  'inline-flex flex-row items-center justify-center rounded-border-radius-rounded-lg',
  {
    variants: {
      appearance: {
        primary: 'bg-button-primary-bg hover:bg-button-primary-bg-hover',
        'brand-primary': 'bg-button-primary-bg hover:bg-button-primary-bg-hover',
        secondary:
          'border border-button-secondary-stroke bg-button-secondary-bg hover:bg-button-secondary-bg-hover',
        ghost: 'bg-transparent hover:bg-base-bg-3',
        destructive: 'bg-button-destructive-bg hover:bg-button-destructive-bg-hover',
        'destructive-ghost': 'bg-transparent hover:bg-status-danger-100',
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

export interface ButtonProps {
  appearance?: ButtonAppearance;
  size?: ButtonSize;
  label?: string;
  disabled?: boolean;
  iconLeft?: (props: { size: number; color: string }) => React.ReactNode;
  iconRight?: (props: { size: number; color: string }) => React.ReactNode;
  className?: string;
  onClick?: () => void;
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
  onClick,
}: ButtonProps) {
  const iconSize = iconSizeMap[size];

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        buttonVariants({ appearance: disabled ? undefined : appearance, size }),
        disabled && 'bg-base-bg-disabled opacity-100 cursor-not-allowed',
        className
      )}
    >
      {iconLeft && (
        <span className="inline-flex items-center justify-center">
          {iconLeft({ size: iconSize, color: getIconColor(appearance, disabled) })}
        </span>
      )}
      <span
        className={cn(
          labelVariants({
            appearance: disabled ? undefined : appearance,
            size,
          }),
          disabled && 'text-base-content-disabled'
        )}
      >
        {label}
      </span>
      {iconRight && (
        <span className="inline-flex items-center justify-center">
          {iconRight({ size: iconSize, color: getIconColor(appearance, disabled) })}
        </span>
      )}
    </button>
  );
}

export default Button;
