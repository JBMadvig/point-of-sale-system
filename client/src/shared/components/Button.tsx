import { Button as BaseButton } from '@base-ui/react/button';
import type { ComponentProps } from 'react';

const variants = {
    primary:
        'bg-accent-hover text-accent-text enabled:hover:brightness-90 dark:bg-accent dark:enabled:hover:brightness-110',
    secondary: 'border border-text-muted/30 bg-surface text-text enabled:hover:bg-support',
    ghost: 'text-text enabled:hover:bg-support',
};

const sizes = {
    default: 'min-h-11 px-4 sm:px-5 py-2 text-base',
    compact: 'min-h-9 px-3 py-1.5 text-sm',
    icon: 'size-10 shrink-0',
};

type ButtonProps = Omit<ComponentProps<typeof BaseButton>, 'className' | 'render'> & {
    variant?: keyof typeof variants;
    size?: keyof typeof sizes;
    className?: string;
};

export function Button({
    variant = 'primary',
    size = 'default',
    type = 'button',
    className,
    ...props
}: ButtonProps) {
    return (
        <BaseButton
            {...props}
            type={type}
            className={[
                'inline-flex cursor-pointer items-center justify-center gap-2 rounded-full font-semibold transition-[background-color,color,filter]',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                'disabled:cursor-not-allowed disabled:opacity-50',
                variants[variant],
                sizes[size],
                className,
            ]
                .filter(Boolean)
                .join(' ')}
        />
    );
}
