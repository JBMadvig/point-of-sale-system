import { useRef } from 'react';
import { Navigate } from 'react-router';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import ScannerComponent from '../../shared/components/ScannerComponent';
import { deviceRoutes } from '../../shared/types/routes';

export default function Login() {
    const { user, isLoading, qrLogin } = useAuth();
    const toast = useToast();
    const pending = useRef(false);

    if (isLoading) return null;
    if (user) return <Navigate to={deviceRoutes.pos} replace />;

    const onScanned = async (token: string) => {
        if (pending.current) return;
        pending.current = true;
        try {
            await qrLogin(token);
        } catch {
            toast.add({ title: 'Unable to log in. Try a new QR code.', type: 'error' });
        } finally {
            pending.current = false;
        }
    };

    return (
        <div>
            <h2 className='text-2xl font-bold text-text'>POS Login</h2>
            <p>Scan the login QR code from your phone.</p>
            <ScannerComponent qrCodeSuccessCallback={onScanned} scanCooldownMs={1500} />
        </div>
    );
}
