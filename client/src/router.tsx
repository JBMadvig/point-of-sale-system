import { createBrowserRouter, Navigate, Outlet } from 'react-router';
import { DeviceProvider } from './providers/device/DeviceProvider';
import { WebSocketProvider } from './providers/websocket/WebsocketProvider';
import Landing from './pages/unit/Landing';
import { RequireAuth } from './providers/auth/RequireAuth';
import { RequireDevice } from './providers/device/RequireDevice';
import PointOfSale from './pages/device/pos/page';
import ActivateDevice from './pages/device/ActivateDevice';
import POSLogin from './pages/device/Login';
import UnitLogin from './pages/unit/Login';
import { unitRoutes, deviceRoutes } from './shared/types/routes';
import { cleanPath } from './lib/utils/clean-path';

export const router = createBrowserRouter([
    { path: '/', element: <Navigate to={unitRoutes.login} replace /> },
    {
        path: unitRoutes.root,
        children: [
            { index: true, element: <Navigate to={unitRoutes.login} replace /> },
            { path: cleanPath(unitRoutes.login), element: <UnitLogin /> },
            {
                element: <RequireAuth />,
                children: [{ path: cleanPath(unitRoutes.landing), element: <WebSocketProvider><Landing /></WebSocketProvider> }],
            },
        ],
    },
    {
        path: deviceRoutes.root,
        element: <DeviceProvider><Outlet /></DeviceProvider>,
        children: [
            { index: true, element: <Navigate to={deviceRoutes.activate} replace /> },
            // Public routes — accessible without an activated device
            { path: cleanPath(deviceRoutes.activate), element: <ActivateDevice /> },
            // Device-gated routes — require an activated device cookie
            {
                element: <RequireDevice />,
                children: [
                    { path: deviceRoutes.login, element: <POSLogin /> },
                    {
                        element: <RequireAuth />,
                        children: [{
                            element: <WebSocketProvider pos><Outlet /></WebSocketProvider>,
                            children: [
                                { path: deviceRoutes.pos, element: <PointOfSale /> },
                                {
                                    element: <RequireAuth allowedRoles={['admin', 'sudo-admin']} />,
                                    children: [{ path: deviceRoutes.inventory, element: <div>Inventory</div> }],
                                },
                            ],
                        }],
                    },
                ],
            },
        ],
    },
]);
