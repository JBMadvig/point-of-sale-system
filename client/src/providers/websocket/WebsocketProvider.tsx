import { type ReactNode, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { WebSocketContextType, WSListener, WSMessage } from '../../shared/types/websocket';
import { useAuth } from '../../hooks/useAuth';
import { ApiError } from '../../lib/api';
import { authApi } from '../../endpoints/auth/api';
import { Ctx } from './WebsocketContext';

export function WebSocketProvider({ children, pos = false }: { children: ReactNode; pos?: boolean }) {
	const qc = useQueryClient();
	const userId = useAuth().user?._id;
	const listeners = useRef<Map<string, Set<WSListener>>>(new Map());
	const [connected, setConnected] = useState(false);

	useEffect(() => {
		const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
		const host = import.meta.env.VITE_WS_HOST ?? window.location.host;
		let socket: WebSocket;
		let retry: ReturnType<typeof setTimeout>;
		let stopped = false;

		function connect() {
			socket = new WebSocket(`${protocol}//${host}/api/auth/ws${pos ? '/pos' : ''}`);
			socket.onopen = () => {
				setConnected(true);
				if (!pos) qc.invalidateQueries({ queryKey: ['pos-session', userId] });
			};
			socket.onmessage = (e) => {
				const msg: WSMessage = JSON.parse(e.data);
				if (msg.type === 'item-scanned' || msg.type === 'new-item-scanned') {
					qc.setQueryData(['last-scanned-item', userId], msg);
				}
				if (msg.type === 'pos-login' || msg.type === 'pos-logout') {
					qc.invalidateQueries({ queryKey: ['pos-session', userId] });
				}
				listeners.current.get(msg.type)?.forEach((fn) => fn(msg));
			};
			socket.onclose = () => {
				setConnected(false);
				retry = setTimeout(reconnect, 3000);
			};
		}

		async function reconnect() {
			// A socket also closes when its access token expires. Renew via HTTP.
			try {
				const current = await authApi.me();
				if (stopped) return;
				if (current._id !== userId) qc.setQueryData(['auth', 'me'], current);
				else connect();
			} catch (error) {
				if (stopped) return;
				if (error instanceof ApiError && error.status === 401) {
					qc.setQueryData(['auth', 'me'], null);
					return;
				}
				retry = setTimeout(reconnect, 3000);
			}
		}

		retry = setTimeout(connect, 0);
		return () => {
			stopped = true;
			clearTimeout(retry);
			if (!socket) return;
			socket.onclose = null;
			socket.onmessage = null;
			socket.onopen = null;
			if (socket.readyState === WebSocket.CONNECTING) {
				socket.addEventListener('open', () => socket.close());
			} else {
				socket.close();
			}
		};
	}, [pos, qc, userId]);

	const value: WebSocketContextType = {
		connected,
		on: (event, listener) => {
			if (!listeners.current.has(event)) listeners.current.set(event, new Set());
			listeners.current.get(event)!.add(listener as WSListener);
			return () => listeners.current.get(event)?.delete(listener as WSListener);
		},
	};

	return <Ctx.Provider value={value}>{children}</Ctx.Provider>
};
