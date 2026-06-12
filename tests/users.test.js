/**
 * Users Integration Tests
 */
import { setupTestEnvironment, seedDatabase } from './setup.js';
import { createTestServer, api, getAppToken, loginAsMaster } from './helpers.js';

let cleanup, server, master;

// ── Test setup: initialize DB, seed data, create server ──
beforeAll(async () => {
	cleanup = await setupTestEnvironment();
	await seedDatabase();
	server = await createTestServer();
	master = await loginAsMaster();
}, 30000);

// ── Teardown: close server, stop MongoDB ──
afterAll(async () => {
	if (server) server.close();
	if (cleanup) await cleanup();
});

test('GET /apis/user returns my profile', async () => {
	const res = await api('GET', '/apis/user', { userToken: master.userToken });
	expect(res.status).toBe(200);
	expect(res.body.data.email).toBe('admin@lowert.test');
	expect(res.body.data.id).toBeDefined();
});

test('GET /apis/user fails without token', async () => {
	const res = await api('GET', '/apis/user');
	expect(res.body.code).toBe('1542');
});

test('PUT /apis/user updates profile', async () => {
	const res = await api('PUT', '/apis/user', { userToken: master.userToken, body: { full_name: 'Updated Admin' } });
	expect(res.status).toBe(200);
	expect(res.body.data.full_name).toBe('Updated Admin');
});

test('PUT /apis/user/password changes password', async () => {
	// Register a disposable user
	const email = `pw_${Date.now()}@test.com`;
	const reg = await api('POST', '/apis/auth/register', { appToken: master.appToken, body: { email, password: 'TestPass@123', full_name: 'PW Test' } });
	const userToken = reg.body.data.token.access_token;

	const changeRes = await api('PUT', '/apis/user/password', { userToken, body: { current_password: 'TestPass@123', new_password: 'NewPass@456' } });
	expect(changeRes.status).toBe(200);

	const loginRes = await api('POST', '/apis/auth/login', { body: { email, password: 'NewPass@456' } });
	expect(loginRes.status).toBe(200);
});

test('PUT /apis/user/password fails with wrong password', async () => {
	const res = await api('PUT', '/apis/user/password', { userToken: master.userToken, body: { current_password: 'Wrong@999', new_password: 'New@456' } });
	expect(res.body.code).toBe('1434');
});

test('GET /apis/users lists all (admin)', async () => {
	const res = await api('GET', '/apis/users', { userToken: master.userToken });
	expect(res.status).toBe(200);
	expect(Array.isArray(res.body.data)).toBe(true);
	expect(res.body.data.length).toBeGreaterThanOrEqual(1);
});

test('POST /apis/users creates user (admin)', async () => {
	const email = `au_${Date.now()}@test.com`;
	const res = await api('POST', '/apis/users', { userToken: master.userToken, body: { email, password: 'NewUser@123', full_name: 'Admin Created', group_key: 'consumers' } });
	expect(res.status).toBe(200);
	expect(res.body.data.email).toBe(email);
});

test('GET /apis/users/search finds users', async () => {
	const email = `srch_${Date.now()}@test.com`;
	await api('POST', '/apis/users', { userToken: master.userToken, body: { email, password: 'Test@123', full_name: 'Search User', group_key: 'consumers' } });

	const res = await api('GET', '/apis/users/search?q=srch', { userToken: master.userToken });
	expect(res.status).toBe(200);
	expect(res.body.data.length).toBeGreaterThanOrEqual(1);
	expect(res.body.data.some(u => u.email === email)).toBe(true);
});

test('GET /apis/users/:id returns user', async () => {
	const res = await api('GET', `/apis/users/${master.user.id}`, { userToken: master.userToken });
	expect(res.status).toBe(200);
	expect(res.body.data.email).toBe(master.user.email);
	expect(res.body.data.password).toBeUndefined();
});

test('PUT /apis/users/:id updates user (admin)', async () => {
	const res = await api('PUT', `/apis/users/${master.user.id}`, { userToken: master.userToken, body: { full_name: 'Admin Updated', is_active: true } });
	expect(res.status).toBe(200);
	expect(res.body.data.full_name).toBe('Admin Updated');
});

test('DELETE /apis/users/:id soft-deletes user', async () => {
	const email = `del_${Date.now()}@test.com`;
	const cr = await api('POST', '/apis/users', { userToken: master.userToken, body: { email, password: 'Test@123', full_name: 'Delete Me', group_key: 'consumers' } });
	const uid = cr.body.data.id;

	const delRes = await api('DELETE', `/apis/users/${uid}`, { userToken: master.userToken });
	expect(delRes.status).toBe(200);

	const getRes = await api('GET', `/apis/users/${uid}`, { userToken: master.userToken });
	expect(getRes.body.code).toBe('1432');
});
