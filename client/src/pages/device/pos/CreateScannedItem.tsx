import { useForm } from 'react-hook-form';
import { useToast } from '../../../hooks/useToast';
import { api, ApiError } from '../../../lib/api';
import { FormInput, FormSelect } from '../../../shared/components/FormField';

type ItemFields = {
    name: string;
    company: string;
    primaryCategory: string;
    secondaryCategory: string;
    volume: number;
    abv: number;
    amount: number;
    price: number;
};

type Props = {
    barcode: string;
    currency: string;
    onClose: () => void;
};

export default function CreateScannedItem({ barcode, currency, onClose }: Props) {
    const toast = useToast();
    const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<ItemFields>({
        defaultValues: { amount: 1, abv: 0, primaryCategory: 'other' },
    });

    const createItem = async (values: ItemFields) => {
        try {
            const { itemAdded } = await api<{ itemAdded: { name: string } }>('/api/items/create-item', {
                method: 'POST',
                json: { ...values, name: values.name.trim(), company: values.company.trim(), barcode, currency },
            });
            toast.add({ title: `Created ${itemAdded.name}`, type: 'success' });
            onClose();
        } catch (error) {
            const duplicate = error instanceof ApiError && error.status === 409;
            setError('root', {
                message: duplicate
                    ? 'This code is already registered. Scan it again to load the existing item.'
                    : 'Could not create the item. Check the details and try again.',
            });
        }
    };

    return (
        <form onSubmit={handleSubmit(createItem)} className='w-full max-w-lg rounded-xl border border-border bg-dominant p-5'>
            <h2 className='text-lg font-bold'>Create item</h2>
            <p className='mt-1 break-all text-sm text-text-muted'>New code · {barcode}</p>
            <fieldset disabled={isSubmitting} className='mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2'>
                <FormInput label='Product name' required pattern='.*\S.*' {...register('name')} />
                <FormInput label='Company' required pattern='.*\S.*' {...register('company')} />
                <FormSelect label='Category' {...register('primaryCategory')}>
                    <option value='beer'>Beer</option>
                    <option value='cider'>Cider</option>
                    <option value='wine'>Wine</option>
                    <option value='spirit'>Spirit</option>
                    <option value='soda'>Soda</option>
                    <option value='other'>Other</option>
                </FormSelect>
                <FormInput label='Subcategory (optional)' {...register('secondaryCategory')} />
                <FormInput label='Volume (ml)' type='number' min='0' step='any' required {...register('volume', { valueAsNumber: true })} />
                <FormInput label='Alcohol (%)' type='number' min='0' max='100' step='any' required {...register('abv', { valueAsNumber: true })} />
                <FormInput label='Quantity' type='number' min='1' required {...register('amount', { valueAsNumber: true })} />
                <FormInput label={`Total paid (${currency})`} type='number' min='0' step='0.01' required {...register('price', { valueAsNumber: true })} />
            </fieldset>
            {errors.root && <p role='alert' className='mt-4 text-danger'>{errors.root.message}</p>}
            <div className='mt-5 flex justify-end gap-3'>
                <button type='button' className='cursor-pointer px-4' disabled={isSubmitting} onClick={onClose}>Cancel</button>
                <button type='submit' disabled={isSubmitting} className='h-11 cursor-pointer rounded-md bg-accent px-5 font-semibold text-accent-text hover:bg-accent-hover'>
                    {isSubmitting ? 'Saving…' : 'Create item'}
                </button>
            </div>
        </form>
    );
}
