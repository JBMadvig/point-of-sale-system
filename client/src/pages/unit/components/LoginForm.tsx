import { Button } from '@base-ui/react/button';
import { Fieldset } from '@base-ui/react/fieldset';
import { Form } from '@base-ui/react/form';

import { useForm, type SubmitHandler } from 'react-hook-form';
import { validateEmail } from '../../../lib/validators/email.validator';
import { FormInput } from '../../../shared/components/FormField';
import { useSlidingPanel } from '../../../shared/components/SlidingPanelContext';
import LoginInfoPanel from './LoginInfoPanel';
import { useAuth } from '../../../hooks/useAuth';

interface LoginFormReq {
    email: string;
    password: string;
}

export default function LoginForm() {
    const { login } = useAuth();
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<LoginFormReq>();
    const { openPanel } = useSlidingPanel();

    const onSubmit: SubmitHandler<LoginFormReq> = async (data) => {
        try {
            await login(data.email, data.password);
        } catch {
            setError('root', { message: 'Login failed. Check your credentials and try again.' });
        }
    };

    return (
        <Form className='flex w-full items-center justify-center' onSubmit={handleSubmit(onSubmit)}>
            <Fieldset.Root className='flex w-full max-w-64 flex-col gap-4'>
                <Fieldset.Legend className='border-b border-border pb-3 text-lg font-bold text-text'>
                    <div className='text-lg flex flex-row gap-2 items-center font-bold text-text'>
                        <span>Login</span>
                        <button type='button' onClick={() => openPanel(<LoginInfoPanel />)}>
                            <svg
                                xmlns='http://www.w3.org/2000/svg'
                                width='20'
                                height='20'
                                fill='currentColor'
                                viewBox='0 0 24 24'
                            >
                                <path d='M11 11h2v6h-2zm0-4h2v2h-2z'></path>
                                <path d='M12 22c5.51 0 10-4.49 10-10S17.51 2 12 2 2 6.49 2 12s4.49 10 10 10m0-18c4.41 0 8 3.59 8 8s-3.59 8-8 8-8-3.59-8-8 3.59-8 8-8'></path>
                            </svg>
                        </button>
                    </div>
                </Fieldset.Legend>

                <FormInput
                    label='Email'
                    autoComplete='username'
                    error={errors.email?.message}
                    {...register('email', { required: 'Email is required', validate: validateEmail })}
                />
                <FormInput
                    label='Password'
                    type='password'
                    autoComplete='current-password'
                    error={errors.password?.message}
                    {...register('password', { required: 'Password is required' })}
                />
                {errors.root && <p role='alert'>{errors.root.message}</p>}
                <Button
                    disabled={isSubmitting}
                    type='submit'
                    className='flex cursor-pointer items-center justify-center h-10 px-3.5 m-0 outline-0 border border-border rounded-md bg-dominant font-inherit text-base font-normal leading-6 text-text select-none hover:data-disabled:bg-dominant hover:bg-support active:data-disabled:bg-dominant active:bg-support focus-visible:outline-2 focus-visible:outline-accent focus-visible:-outline-offset-1 data-disabled:text-text-muted'
                >
                    Login
                </Button>
            </Fieldset.Root>
        </Form>
    );
}
