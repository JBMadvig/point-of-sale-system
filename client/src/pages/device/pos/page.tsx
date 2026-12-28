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
            <h1 className='text-2xl font-bold'>Point of sale</h1>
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
            <Button
                variant='secondary'
                onClick={() => logout(true).catch(() =>
                    toast.add({ title: 'Unable to log out. Please retry.', type: 'error' })
                )}
            >
                Log out
            </Button>
        </main>
    );
}
