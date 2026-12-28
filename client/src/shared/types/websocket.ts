export type WSMessage =
    | { type: 'pos-login' | 'pos-logout'; userId: string }
    | { type: 'new-item-scanned'; barcode: string }
    | {
        type: 'item-scanned';
        currency: string;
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
    };

export type WSListener<T extends WSMessage = WSMessage> = (data: T) => void;

export interface WebSocketContextType {
	connected: boolean;
	on: <T extends WSMessage>(event: T['type'], listener: WSListener<T>) => () => void;
}
