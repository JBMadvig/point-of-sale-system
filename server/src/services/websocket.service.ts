import { FastifyInstance, FastifyRequest, preHandlerHookHandler } from 'fastify';

import { authenticateHook } from '@lib/auth-hooks';
import { deviceTokenHook } from '@lib/device-auth-hook';
import { ForbiddenError } from '@lib/http-errors';
import { JWTPayload } from '@lib/jwt-helper';

type Scan = {
    type: 'item-scanned',
    currency: string,
    item: {
        id: string;
        name: string;
        company: string;
        barcode: string | null;
        primaryCategory: string;
        secondaryCategory: string;
        averagePrice: number;
        currentStock: number;
        abv: number;
        volume: number;
    };
} | {
    type: 'new-item-scanned',
    barcode: string;
};

interface Connection {
    socket: WebSocket;
    user: JWTPayload;
    deviceId?: string;
    deviceName?: string;
}

const connections = new Set<Connection>();

function forUser(user: JWTPayload) {
    return Array.from(connections).filter(conn =>
        conn.user.userId === user.userId && conn.user.tokenVersion === user.tokenVersion &&
        conn.socket.readyState === conn.socket.OPEN,
    );
}

export function connectedDevice(user: JWTPayload) {
    return forUser(user).find(conn => conn.deviceId);
}

export function sendScan(user: JWTPayload, scan: Scan) {
    for (const conn of forUser(user)) {
        if (conn.deviceId) conn.socket.send(JSON.stringify(scan));
    }
}

export function disconnectDevice(deviceId: string) {
    for (const conn of connections) {
        if (conn.deviceId !== deviceId) continue;
        removeConnection(conn);
        conn.socket.close();
    }
}

function notifyPhone(user: JWTPayload, type: 'pos-login' | 'pos-logout') {
    for (const conn of forUser(user)) {
        if (!conn.deviceId) conn.socket.send(JSON.stringify({ type, userId: user.userId }));
    }
}

function removeConnection(conn: Connection) {
    if (connections.delete(conn) && conn.deviceId) notifyPhone(conn.user, 'pos-logout');
}

function connect(socket: WebSocket, req: FastifyRequest) {
    // Rooms are derived from authenticated cookies. Clients cannot select another user.
    const conn = {
        socket,
        user: req.user,
        deviceId: req.device?._id.toString(),
        deviceName: req.device?.deviceName,
    };
    connections.add(conn);
    const expiry = setTimeout(() => socket.close(), req.user.exp * 1000 - Date.now()).unref();
    if (conn.deviceId) notifyPhone(req.user, 'pos-login');

    socket.addEventListener('close', () => {
        clearTimeout(expiry);
        removeConnection(conn);
    });
}

const checkOrigin: preHandlerHookHandler = (req, _reply, done) => {
    const origin = req.headers.origin;
    if (origin && (!URL.canParse(origin) || new URL(origin).host !== req.headers.host)) {
        throw new ForbiddenError('WebSocket origin denied');
    }
    done();
};

export async function initWebsocket(app: FastifyInstance) {
    await app.register(function (fastify, _opts, done) {
        fastify.get('/api/auth/ws', {
            websocket: true,
            preHandler: [ checkOrigin, authenticateHook ],
        }, connect);
        fastify.get('/api/auth/ws/pos', {
            websocket: true,
            preHandler: [ checkOrigin, authenticateHook, deviceTokenHook ],
        }, connect);
        done();
    });
}
