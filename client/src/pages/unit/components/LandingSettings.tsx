import { Button } from '../../../shared/components/Button';
import { useToast } from '../../../hooks/useToast';
import { useAuth } from '../../../hooks/useAuth';
import { PanelContent, PanelItem } from '../../../shared/components/SlidingPanel';
import { ButtonGroup } from '../../../shared/components/ButtonGroup';
import { ThemeButton } from '../../../shared/components/ThemeButton';

export default function LandingSettings() {
    const toast = useToast();
    const { logout } = useAuth();

    const onLogOut = async () => {
        try {
            await logout();
        } catch {
            toast.add({ title: 'Unable to log out. Please retry.', type: 'error' });
        }
    };

    return (
        <PanelContent className='flex flex-col gap-4 justify-between h-full'>
            <PanelItem className='flex flex-col gap-2'>
                <h2 className='text-2xl font-bold text-text'>Settings</h2>
            </PanelItem>
            <PanelItem className='flex flex-col gap-2'>
                <h3 className='text-lg font-semibold text-text'>Color mode</h3>
                <p>Choose how the color scheme of the app should look.</p>
                <ButtonGroup>
                    <ThemeButton theme='system' text='System' />
                    <ThemeButton theme='light' text='Light mode' />
                    <ThemeButton theme='dark' text='Dark Mode' />
                </ButtonGroup>
            </PanelItem>
            <PanelItem className='flex flex-col gap-2 mt-auto'>
                <h3 className='text-lg font-semibold text-text'>Logout</h3>
                <Button variant='secondary' onClick={onLogOut}>
                    Logout
                </Button>
            </PanelItem>
        </PanelContent>
    );
}
