const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { once } = require('node:events');
const { after, before, test } = require('node:test');
const mongoose = require('mongoose');
const { buildServer } = require('../dist');
const { UserModel } = require('../dist/lib/mongodb/models/user.model');
const { ItemModel } = require('../dist/lib/mongodb/models/item.model');
const { seedDatabase } = require('../dist/lib/mongodb/seed');
const { initCurrencyService, destroyCurrencyService } = require('../dist/services/currency.service');

const password = randomUUID();
const admin = { email: 'admin@example.org', password };
const phone = { email: 'user@example.org', password };
const item = {
    name: 'Soda', company: 'Test', primaryCategory: 'soda', secondaryCategory: 'cola',
    volume: 330, abv: 0, amount: 2, price: 24, currency: 'DKK',
};
const dbName = 'pos_test_' + randomUUID();
let app;
let adminSession;
let phoneSession;

function cookies(response) {
    return response.cookies.map(({ name, value }) => name + '=' + value).join('; ');
}

async function request(path, cookie, payload, expected = 200) {
    const response = await app.inject({
        method: payload === undefined ? 'GET' : 'POST',
        url: '/api/' + path,
        headers: cookie ? { cookie } : {},
        payload,
    });
    assert.equal(response.statusCode, expected, path + ' returned ' + response.statusCode);
    return response;
}

before(async () => {
    await mongoose.connect(process.env.TEST_MONGODB_URL || 'mongodb://127.0.0.1:27017/?directConnection=true', {
        dbName, serverSelectionTimeoutMS: 3000,
    });
    await Promise.all([UserModel.init(), ItemModel.init()]);
    app = await buildServer(randomUUID());
    await UserModel.create({ ...admin, name: 'Admin', role: 'sudo-admin' });
    await UserModel.create({ ...phone, name: 'Customer', currency: 'EUR', balance: 750 });
    adminSession = cookies(await request('auth/login', null, admin));
    phoneSession = cookies(await request('auth/login', null, phone));
});

after(async () => {
    destroyCurrencyService();
    await app?.close();
    if (mongoose.connection.name === dbName) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
});

test('a configured seed account is not recreated in a populated database', async () => {
    process.env.SEED_ADMIN_EMAIL = 'bootstrap@example.org';
    process.env.SEED_ADMIN_PASSWORD = randomUUID();
    await seedDatabase();
    assert.equal(await UserModel.countDocuments(), 2);
});

test('inventory rejects invalid purchases and serializes items with and without barcodes', async () => {
    const path = 'items/create-item';
    await request(path, null, { ...item, barcode: 'XYZ' }, 401);
    for (const barcode of [undefined, null, '', '   ']) {
        await request(path, phoneSession, { ...item, barcode }, 403);
    }
    for (const amount of [0, -1]) await request(path, adminSession, { ...item, amount }, 400);
    await request(path, adminSession, { ...item, currency: 'XYZ' }, 400);
    assert.equal(await ItemModel.countDocuments(), 0);
    for (const barcode of [null, undefined, 'ABC']) {
        await request(path, adminSession, { ...item, barcode });
    }
    await request(path, adminSession, { ...item, barcode: 'ABC' }, 409);
    const collection = await request('items/get-items-collection', phoneSession);
    const inventory = await request('items/get-items-inventory', adminSession, {
        page: 1, entriesPrPage: 10, sortBy: 'name', sortDirection: 'ascending',
    });
    for (const result of [collection.json(), inventory.json()]) {
        assert.equal(result.items.length, 3);
        assert.equal(result.items.filter(row => row.barcode === null).length, 2);
        assert.ok(result.items.every(row => row.company === 'Test' && row.averagePrice === 12));
    }
});

test('regular users can create a new code once without getting inventory access', async () => {
    const path = '/api/items/create-item';
    const create = barcode => app.inject({
        method: 'POST', url: path, headers: { cookie: phoneSession }, payload: { ...item, barcode },
    });
    const responses = await Promise.all([create(' 00123 '), create('00123')]);
    assert.deepEqual(responses.map(r => r.statusCode).sort(), [200, 409]);
    await request('items/create-item', phoneSession, { ...item, barcode: '00123', amount: 5 }, 409);
    const entries = await ItemModel.find({ barcode: '00123' });
    assert.equal(entries.length, 1);
    assert.equal(entries[0].currentStock, item.amount);
    await request('items/get-items-inventory', phoneSession, {
        page: 1, entriesPrPage: 10, sortBy: 'name', sortDirection: 'ascending',
    }, 403);
});

test('balances agree across login, profile, refresh and admin views including rate outages', async t => {
    const initial = (await request('auth/me', phoneSession)).json();
    assert.deepEqual([initial.balance, initial.currency, initial.preferredCurrency], [750, 'DKK', 'EUR']);
    await request('users/' + initial._id, adminSession, { balance: 100 }, 400);
    t.mock.method(global, 'fetch', async () => Response.json({ date: 'fixture', rates: { EUR: 1 / 7.5 } }));
    t.after(destroyCurrencyService);
    await initCurrencyService();
    for (const profile of [
        (await request('auth/login', null, phone)).json().user,
        (await request('auth/me', phoneSession)).json(),
        (await request('auth/refresh', phoneSession, {})).json().user,
        (await request('users/' + initial._id, adminSession)).json(),
    ]) assert.deepEqual([profile.balance, profile.currency], [100, 'EUR']);
    const list = (await request('users/sudo-admin-data', adminSession)).json();
    const row = list.find(entry => entry._id === initial._id);
    assert.deepEqual([row.balance, row.currency, row.preferredCurrency], [750, 'DKK', 'EUR']);
});

test('only an activated POS can receive scans and status follows its connection', async t => {
    t.after(() => { for (const client of app.websocketServer.clients) client.terminate(); });
    const ws = '/api/auth/ws';
    const connect = (path, cookie) => app.injectWS(path, { headers: { cookie } });
    await assert.rejects(connect(ws, ''), /401/);
    await assert.rejects(app.injectWS(ws, {
        headers: { cookie: phoneSession, host: 'localhost', origin: 'https://other.example.org' },
    }), /403/);
    await assert.rejects(connect(ws + '/pos', phoneSession), /401/);
    const device = cookies(await request('auth/device-activate', null, { ...admin, deviceName: 'Counter' }));
    const { qrToken } = (await request('auth/qr-token', phoneSession, {})).json();
    const login = await request('auth/qr-login', device, { qrToken });
    await request('auth/qr-login', device, { qrToken }, 401);
    const userId = login.json().user._id;
    const posCookie = device + '; ' + cookies(login);
    const mobile = await connect(ws, phoneSession);
    t.after(() => mobile.terminate());
    const loggedIn = once(mobile, 'message', { signal: AbortSignal.timeout(3000) });
    const pos = await connect(ws + '/pos', posCookie);
    t.after(() => pos.terminate());
    assert.equal(JSON.parse((await loggedIn)[0]).type, 'pos-login');
    const status = async cookie => (await request('auth/pos-status', cookie)).json();
    assert.deepEqual(await status(phoneSession), { loggedIn: true, userId, deviceName: 'Counter' });
    assert.deepEqual(await status(adminSession), { loggedIn: false });
    const unknown = once(pos, 'message', { signal: AbortSignal.timeout(3000) });
    await request('items/scan', phoneSession, { barcode: ' XYZ ', targetUserId: userId });
    assert.deepEqual(JSON.parse((await unknown)[0]), { type: 'new-item-scanned', barcode: 'XYZ' });
    const created = await request('items/create-item', posCookie, { ...item, barcode: 'XYZ' });
    assert.equal(created.json().itemAdded.barcode, 'XYZ');
    const scanned = once(pos, 'message', { signal: AbortSignal.timeout(3000) });
    await request('items/scan', phoneSession, { barcode: 'XYZ', targetUserId: userId });
    const message = JSON.parse((await scanned)[0]);
    assert.equal(message.type, 'item-scanned');
    assert.equal(message.item.barcode, 'XYZ');
    const loggedOut = once(mobile, 'message', { signal: AbortSignal.timeout(3000) });
    await request('auth/pos-logout', posCookie, {});
    assert.equal(JSON.parse((await loggedOut)[0]).type, 'pos-logout');
    assert.deepEqual(await status(phoneSession), { loggedIn: false });
});

test('the last sudo admin is protected and self edits only refresh cookies', async () => {
    const id = (await request('auth/me', adminSession)).json()._id;
    await request('users/' + id, adminSession, { role: 'admin' }, 403);
    await UserModel.create({ email: 'backup@example.org', password, name: 'Backup', role: 'sudo-admin' });
    const edited = await request('users/' + id, adminSession, { role: 'admin' });
    assert.deepEqual(Object.keys(edited.json()), ['user']);
    await request('auth/me', adminSession, undefined, 401);
    await request('auth/refresh', adminSession, {}, 401);
    const changed = await request('users/' + id + '/change-password', cookies(edited), {
        currentPassword: password, newPassword: randomUUID(),
    });
    assert.deepEqual(changed.json(), { success: true });
    await request('auth/me', cookies(changed));
});
