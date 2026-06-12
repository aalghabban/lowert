/**
 * RBAC Edge Cases & Validation Tests
 */
import { setupTestEnvironment, seedDatabase } from './setup.js';
import { createTestServer, api, getAppToken, loginAsMaster } from './helpers.js';

let cleanup, server, master, appToken;

beforeAll(async () => {
	cleanup = await setupTestEnvironment();
	await seedDatabase();
	server = await createTestServer();
	master = await loginAsMaster();
	appToken = master.appToken;
}, 30000);

afterAll(async () => {
	if (server) server.close();
	if (cleanup) await cleanup();
});

// ── RBAC: Group Permissions ──

test('Consumer cannot access groups list (admin)', async () => {
	const email = `rbac_${Date.now()}@test.com`;
	const reg = await api('POST', '/apis/auth/register', { appToken, body: { email, password: 'Test@123', full_name: 'RBAC' } });
	const token = reg.body.data.token.access_token;

	const res = await api('GET', '/apis/groups', { userToken: token });
	expect(res.body.is_error).toBe(true);
	expect(res.body.code).toBe('1450');
});

test('Consumer cannot access permissions list (admin)', async () => {
	const email = `rbac2_${Date.now()}@test.com`;
	const reg = await api('POST', '/apis/auth/register', { appToken, body: { email, password: 'Test@123', full_name: 'RBAC2' } });
	const token = reg.body.data.token.access_token;

	const res = await api('GET', '/apis/permissions', { userToken: token });
	expect(res.body.is_error).toBe(true);
	expect(res.body.code).toBe('1450');
});

test('Consumer CAN logout', async () => {
	const email = `rbac3_${Date.now()}@test.com`;
	const reg = await api('POST', '/apis/auth/register', { appToken, body: { email, password: 'Test@123', full_name: 'RBAC3' } });
	const token = reg.body.data.token.access_token;

	const res = await api('POST', '/apis/auth/logout', { userToken: token });
	expect(res.status).toBe(200);
});

test('Consumer CAN upload', async () => {
	const email = `rbac4_${Date.now()}@test.com`;
	const reg = await api('POST', '/apis/auth/register', { appToken, body: { email, password: 'Test@123', full_name: 'RBAC4' } });
	const token = reg.body.data.token.access_token;

	// Upload without file should give 1464 (no file) not 1450 (forbidden)
	const res = await api('POST', '/apis/uploads', { userToken: token });
	expect(res.body.code).toBe('1464');
});

// ── Health Endpoint ──

test('GET /apis/health returns detailed info', async () => {
	const res = await api('GET', '/apis/health', { appToken });
	expect(res.status).toBe(200);
	expect(res.body.data.status).toBe('healthy');
	expect(res.body.data.uptime).toBeGreaterThan(0);
	expect(res.body.data.memory).toBeDefined();
	expect(res.body.data.memory.heapUsed).toMatch(/MB/);
	expect(res.body.data.version).toBe('2.0.0-test');
});

// ── Settings ──

test('GET /apis/settings/version returns version', async () => {
	const res = await api('GET', '/apis/settings/version', { appToken });
	expect(res.status).toBe(200);
	expect(res.body.data.version).toBeDefined();
	expect(res.body.data.powered_by).toBeDefined();
});

// ── Soft Delete: Verify resources return 404 after deletion ──

test('Deleted user returns 404', async () => {
	const email = `sd_${Date.now()}@test.com`;
	const cr = await api('POST', '/apis/users', { userToken: master.userToken, body: { email, password: 'Test@123', full_name: 'Soft Del', group_key: 'consumers' } });
	const uid = cr.body.data.id;

	await api('DELETE', `/apis/users/${uid}`, { userToken: master.userToken });

	const res = await api('GET', `/apis/users/${uid}`, { userToken: master.userToken });
	expect(res.body.is_error).toBe(true);
	expect(res.body.code).toBe('1432');

	// Verify list doesn't include deleted
	const list = await api('GET', '/apis/users', { userToken: master.userToken });
	expect(list.body.data.some(u => u._id === uid)).toBe(false);
});

test('Deleted group returns 404', async () => {
	const cr = await api('POST', '/apis/groups', { userToken: master.userToken, body: { name: 'Temp', description: 'Temp group', key: `temp_${Date.now()}`, permissions: ['handshake'] } });
	const gid = cr.body.data._id || cr.body.data.id;

	await api('DELETE', `/apis/groups/${gid}`, { userToken: master.userToken });

	const res = await api('GET', `/apis/groups/${gid}`, { userToken: master.userToken });
	expect(res.body.is_error).toBe(true);
});

test('Deleted permission returns 404', async () => {
	const cr = await api('POST', '/apis/permissions', { userToken: master.userToken, body: { name: 'Temp', description: 'Temp perm', key: `temp_${Date.now()}`, path: '/apis/temp', method: 'GET', type: ['Users'] } });
	const pid = cr.body.data._id || cr.body.data.id;

	await api('DELETE', `/apis/permissions/${pid}`, { userToken: master.userToken });

	const res = await api('GET', `/apis/permissions/${pid}`, { userToken: master.userToken });
	expect(res.body.is_error).toBe(true);
});

test('Deleted application returns 404', async () => {
	const cr = await api('POST', '/apis/applications', { userToken: master.userToken, body: { name: 'Temp App', description: 'Temp', group_key: 'developers' } });
	const aid = cr.body.data._id || cr.body.data.id;

	await api('DELETE', `/apis/applications/${aid}`, { userToken: master.userToken });

	const res = await api('GET', `/apis/applications/${aid}`, { userToken: master.userToken });
	expect(res.body.is_error).toBe(true);
});
