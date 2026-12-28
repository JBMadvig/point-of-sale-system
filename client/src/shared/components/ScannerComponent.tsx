import { Html5Qrcode } from 'html5-qrcode';
import type { QrcodeSuccessCallback } from 'html5-qrcode';
import { useEffect, useRef, useState } from 'react';

interface ScannerComponentProps {
    fps?: number;
    qrbox?: { width: number; height: number };
    scanCooldownMs?: number;
    qrCodeSuccessCallback: QrcodeSuccessCallback;
}

const DEFAULT_QRBOX = { width: 250, height: 250 };

const ScannerComponent = ({
    fps = 10,
    qrbox = DEFAULT_QRBOX,
    scanCooldownMs = 0,
    qrCodeSuccessCallback,
}: ScannerComponentProps) => {
    const divRef = useRef<HTMLDivElement>(null);
    const cleanup = useRef(Promise.resolve());
    const successRef = useRef(qrCodeSuccessCallback);
    const lastScanAt = useRef<number>(0);
    const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

    useEffect(() => {
        successRef.current = qrCodeSuccessCallback;
    });

    useEffect(() => {
        let active = true;
        // A previous camera session can still be releasing the same DOM element.
        const started = cleanup.current.then(async () => {
            if (!active || !divRef.current) return;
            const scanner = new Html5Qrcode(divRef.current.id);
            await scanner.start(
                { facingMode: 'environment' },
                { fps, qrbox },
                (...args) => {
                    const now = Date.now();
                    if (!active || now - lastScanAt.current < scanCooldownMs) return;
                    lastScanAt.current = now;
                    successRef.current(...args);
                },
                () => {},
            );
            if (active) setStatus('ready');
            return scanner;
        }).catch(() => {
            if (active) setStatus('error');
        });

        return () => {
            active = false;
            cleanup.current = started.then(async (scanner) => {
                if (!scanner) return;
                await scanner.stop();
                scanner.clear();
            }).catch((error) => console.error('Scanner cleanup failed', error));
        };
    }, [fps, qrbox, scanCooldownMs]);

    return (
        <div className='relative w-full h-full'>
            {status === 'error' && <p role='alert'>Camera unavailable. Check camera permissions and try again.</p>}
            {status === 'loading' && (
                <div className='absolute inset-0 flex items-center justify-center rounded-xl bg-dominant'>
                    <div className='h-8 w-8 animate-spin rounded-full border-4 border-border border-t-accent' />
                </div>
            )}
            <div ref={divRef} id='barcode-reader' className='w-full overflow-hidden rounded-xl' />
        </div>
    );
};

export default ScannerComponent;
