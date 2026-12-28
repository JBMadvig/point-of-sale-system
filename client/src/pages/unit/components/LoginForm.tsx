import { Button } from '../../../shared/components/Button';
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
                        <Button
                            variant='ghost'
                            size='icon'
                            aria-label='Login information'
                            onClick={() => openPanel(<LoginInfoPanel />)}
                        >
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
                        </Button>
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
                <Button type='submit' disabled={isSubmitting}>
                    Login
                </Button>
            </Fieldset.Root>
        </Form>
    );
}
