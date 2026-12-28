import { type ReactNode } from 'react';

interface ButtonGroupProps {
    children: ReactNode;
    className?: string;
    orientation?: 'horizontal' | 'vertical';
}

export function ButtonGroup({
    children,
    className = '',
    orientation = 'horizontal',
}: ButtonGroupProps) {
    const isHorizontal = orientation === 'horizontal';

    return (
        <div
            role='group'
            className={[
                'flex gap-2',
                isHorizontal ? 'flex-col sm:flex-row sm:flex-wrap' : 'flex-col',
                className,
            ]
                .filter(Boolean)
                .join(' ')}
        >
            {children}
        </div>
    );
}
