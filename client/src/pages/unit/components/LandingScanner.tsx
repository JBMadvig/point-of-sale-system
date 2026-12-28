import { useAuth } from '../../../hooks/useAuth';
import { api } from '../../../lib/api';
import ScannerComponent from '../../../shared/components/ScannerComponent';
import { PanelContent, PanelItem } from '../../../shared/components/SlidingPanel';
import { useSlidingPanel } from '../../../shared/components/SlidingPanelContext';
import { useToast } from '../../../hooks/useToast';

export default function LandingScanner() {
    const toast = useToast();
    const { closePanel } = useSlidingPanel();

    const { user } = useAuth();
    const onScannedBarcode = async (barcode: string) => {
        if (!user) return;
        try {
            const result = await api<{ barcode?: string }>('/api/items/scan', {
                method: 'POST', json: { barcode, targetUserId: user._id },
            });
            if (result.barcode) {
                closePanel();
                toast.add({ title: 'New code. Enter the item details on the terminal.' });
                return;
            }
            toast.add({ title: 'Barcode scanned', type: 'success' });
        } catch {
            toast.add({ title: 'Unable to send barcode', type: 'error' });
        }
    };
    return (
        <PanelContent className='flex flex-col gap-4 h-full'>
            <PanelItem className='flex flex-col gap-2'>
                <h2 className='text-2xl font-bold text-text'>Scan a barcode</h2>
            </PanelItem>
            <PanelItem className='flex flex-col gap-2 flex-1 min-h-0'>
                <ScannerComponent qrCodeSuccessCallback={onScannedBarcode} scanCooldownMs={1500} />
            </PanelItem>
        </PanelContent>
    );
}
