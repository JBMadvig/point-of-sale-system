import { skipToken, useQuery } from '@tanstack/react-query';
import { useAuth } from '../../../hooks/useAuth';
import { useToast } from '../../../hooks/useToast';
import { useWebSocket } from '../../../hooks/useWebSocket';
import type { WSMessage } from '../../../shared/types/websocket';

export default function PointOfSale() {
    const { user, logout } = useAuth();
    const { connected } = useWebSocket();
    const toast = useToast();
    const { data: scan } = useQuery<WSMessage>({
        queryKey: ['last-scanned-item', user?._id],
        queryFn: skipToken,
    });

    return (
        <main className='flex flex-col items-center gap-4 p-6'>
            <h1 className='text-2xl font-bold'>Point of sale</h1>
            <p>{user?.name} · {connected ? 'Ready to scan' : 'Connecting…'}</p>
            {scan?.type === 'item-scanned' && <p>Last scan: {scan.item.name}</p>}
            {scan?.type === 'new-item-scanned' && <p>Unknown barcode: {scan.barcode}</p>}
            <button type='button' onClick={() => logout(true).catch(() =>
                toast.add({ title: 'Unable to log out. Please retry.', type: 'error' })
            )}>Log out</button>
        </main>
    );
}
