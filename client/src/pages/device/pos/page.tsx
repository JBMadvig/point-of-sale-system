import { skipToken, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../../hooks/useAuth';
import { useToast } from '../../../hooks/useToast';
import { useWebSocket } from '../../../hooks/useWebSocket';
import { Button } from '../../../shared/components/Button';
import type { WSMessage } from '../../../shared/types/websocket';
import CreateScannedItem from './CreateScannedItem';

export default function PointOfSale() {
    const { user, logout } = useAuth();
    const { connected } = useWebSocket();
    const toast = useToast();
    const qc = useQueryClient();
    const queryKey = ['last-scanned-item', user?._id];
    const { data: scan } = useQuery<WSMessage | null>({
        queryKey,
        queryFn: skipToken,
    });

    return (
        <main className='flex flex-col items-center gap-4 p-6'>
            <header className='grid w-full grid-cols-[1fr_auto] items-center gap-3 sm:grid-cols-[1fr_auto_1fr]'>
                <h1 className='text-2xl font-bold sm:col-start-2'>Point of sale</h1>
                <Button
                    variant='secondary'
                    className='justify-self-end'
                    onClick={() => logout(true).catch(() =>
                        toast.add({ title: 'Unable to log out. Please retry.', type: 'error' })
                    )}
                >
                    Log out
                </Button>
            </header>
            <p>{user?.name} · {connected ? 'Ready to scan' : 'Connecting…'}</p>
            {scan?.type === 'item-scanned' && <p>Last scan: {scan.item.name}</p>}
            {scan?.type === 'new-item-scanned' && user && (
                <CreateScannedItem
                    key={scan.barcode}
                    barcode={scan.barcode}
                    currency={user.currency}
                    onClose={() => qc.setQueryData<WSMessage | null>(queryKey, current =>
                        current?.type === 'new-item-scanned' && current.barcode === scan.barcode ? null : current
                    )}
                />
            )}
        </main>
    );
}
