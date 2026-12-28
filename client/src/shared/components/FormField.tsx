import { Field } from '@base-ui/react/field';
import type { ComponentProps } from 'react';

const control =
    'h-14 w-full min-w-0 rounded-full border border-text-muted/30 bg-surface px-5 pt-4 text-base text-text outline-none focus:border-accent focus:ring-2 focus:ring-accent/30 disabled:opacity-60';
const caption =
    'pointer-events-none absolute top-2 left-5 text-xs font-medium text-text-muted dark:text-text/80';

type FormInputProps = Omit<
    ComponentProps<typeof Field.Control>,
    'placeholder' | 'className' | 'render'
> & {
    label: string;
    error?: string;
};

export function FormInput({ label, error, ...props }: FormInputProps) {
    return (
        <Field.Root invalid={!!error} className='min-w-0'>
            <div className='relative'>
                <Field.Control
                    {...props}
                    placeholder={label}
                    className={`${control} peer placeholder:text-text-muted dark:placeholder:text-text/80 placeholder-shown:pt-0 aria-invalid:border-danger`}
                />
                <Field.Label className={`${caption} peer-placeholder-shown:opacity-0`}>
                    {label}
                </Field.Label>
            </div>
            {error && (
                <Field.Description role='alert' className='mt-1 px-5 text-xs text-danger'>
                    {error}
                </Field.Description>
            )}
        </Field.Root>
    );
}

type FormSelectProps = Omit<ComponentProps<'select'>, 'className'> & { label: string };

export function FormSelect({ label, children, ...props }: FormSelectProps) {
    return (
        <label className='relative block min-w-0'>
            <span className={caption}>{label}</span>
            <select {...props} className={`${control} cursor-pointer appearance-none pr-10`}>
                {children}
            </select>
            <svg
                aria-hidden='true'
                className='pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 text-text-muted'
                width='16'
                height='16'
                viewBox='0 0 16 16'
            >
                <path
                    d='m3 6 5 5 5-5'
                    fill='none'
                    stroke='currentColor'
                    strokeWidth='1.5'
                    strokeLinecap='round'
                    strokeLinejoin='round'
                />
            </svg>
        </label>
    );
}
