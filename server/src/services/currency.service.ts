import { BadRequestError } from '@lib/http-errors';

const BASE_CURRENCY = 'DKK';
const API_URL = `https://api.frankfurter.dev/v1/latest?base=${BASE_CURRENCY}`;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

let cachedRates: Record<string, number> = {};
let refreshTimeout: ReturnType<typeof setTimeout> | null = null;
let refreshInterval: ReturnType<typeof setInterval> | null = null;

async function fetchRates(): Promise<void> {
    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            console.warn(`Currency API returned ${response.status}, keeping previous rates`);
            return;
        }

        const data = await response.json() as { base: string; date: string; rates: Record<string, number> };
        cachedRates = data.rates;

        console.log(`💱 Currency rates updated (${Object.keys(cachedRates).length} currencies, date: ${data.date})`);
    } catch (error) {
        console.warn('Failed to fetch currency rates, keeping previous rates:', error);
    }
}

/**
 * Calculates milliseconds until the next 16:05 CET (Europe/Copenhagen).
 */
function msUntilNext1605CET(): number {
    const now = new Date();

    const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Europe/Copenhagen',
        hour: 'numeric',
        minute: 'numeric',
        hour12: false,
    });

    const parts = formatter.formatToParts(now);
    const currentHourCET = Number(parts.find(p => p.type === 'hour')?.value ?? 0);
    const currentMinuteCET = Number(parts.find(p => p.type === 'minute')?.value ?? 0);
    const currentMinutesOfDay = currentHourCET * 60 + currentMinuteCET;
    const targetMinutesOfDay = 16 * 60 + 5;

    let diffMinutes = targetMinutesOfDay - currentMinutesOfDay;
    if (diffMinutes <= 0) {
        diffMinutes += 24 * 60;
    }

    return diffMinutes * 60 * 1000;
}

function clearTimers(): void {
    if (refreshTimeout) {
        clearTimeout(refreshTimeout);
        refreshTimeout = null;
    }
    if (refreshInterval) {
        clearInterval(refreshInterval);
        refreshInterval = null;
    }
}

export async function initCurrencyService(): Promise<void> {
    // Clear any existing timers (safety for re-init)
    clearTimers();

    // Fetch immediately on startup
    await fetchRates();

    // Schedule next fetch at 16:05 CET, then every 24h
    const msUntilFirstRefresh = msUntilNext1605CET();
    const hoursUntil = (msUntilFirstRefresh / (1000 * 60 * 60)).toFixed(1);
    console.log(`💱 Next rate refresh in ${hoursUntil}h (16:05 CET daily)`);

    refreshTimeout = setTimeout(() => {
        refreshTimeout = null;
        void fetchRates();
        refreshInterval = setInterval(() => void fetchRates(), ONE_DAY_MS);
    }, msUntilFirstRefresh);
}

export function destroyCurrencyService(): void {
    clearTimers();
    cachedRates = {};
}

function hasRate(currency: string): boolean {
    const rate = cachedRates[currency];
    return Number.isFinite(rate) && rate > 0;
}

export function displayCurrency(preferred: string): string {
    return hasRate(preferred) ? preferred : BASE_CURRENCY;
}

export function requireCurrency(currency: string): void {
    if (currency !== BASE_CURRENCY && !hasRate(currency)) {
        throw new BadRequestError('No exchange rate available for the requested currency');
    }
}

export function convertFromDKK(amount: number, targetCurrency: string): number {
    requireCurrency(targetCurrency);
    if (targetCurrency === BASE_CURRENCY) return amount;
    return Math.round(amount * cachedRates[targetCurrency] * 100) / 100;
}

export function convertToDKK(amount: number, sourceCurrency: string): number {
    requireCurrency(sourceCurrency);
    if (sourceCurrency === BASE_CURRENCY) return amount;
    return Math.round((amount / cachedRates[sourceCurrency]) * 100) / 100;
}

export function getAvailableCurrencies(): string[] {
    return [ BASE_CURRENCY, ...Object.keys(cachedRates).sort() ];
}
