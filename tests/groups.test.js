/**
 * Groups & Permissions Integration Tests
 */
import { setupTestEnvironment, seedDatabase } from './setup.js';
import { createTestServer, api, loginAsMaster } from './helpers.js';

let cleanup, server, master, testGroupId, testPermId;

beforeAll(async () => {
	cleanup = await setupTestEnvironment();
	await seedDatabase();
	server = await createTestServer();
	master = await loginAsMaster();
}, 30000);

afterAll(async () => {
	if (server) server.close();
	if (cleanup) await cleanup();
});

// ── Groups ──

test('GET /apis/groups returns all groups', async () => {
	const res = await api('GET', '/apis/groups', { userToken: master.userToken });
	expect(res.status).toBe(200);
	expect(Array.isArray(res.body.data)).toBe(true);
	expect(res.body.data.length).toBe(4);
	expect(res.body.data.some(g => g.key === 'master')).toBe(true);
});

test('POST /apis/groups creates a group', async () => {
	const res = await api('POST', '/apis/groups', {
		userToken: master.userToken,
		body: { name: 'Test Group', description: 'Testing', key: 'test-group', permissions: ['handshake', 'auth.login'] },
	});
	expect(res.status).toBe(200);
	expect(res.body.data.name).toBe('Test Group');
	expect(res.body.data.key).toBe('test-group');
	expect(res.body.data.permissions.length).toBe(2);
	testGroupId = res.body.data._id || res.body.data.id;
});

test('POST /apis/groups requires name and key', async () => {
	const res = await api('POST', '/apis/groups', { userToken: master.userToken, body: { description: 'No key' } });
	expect(res.body.code).toBe('1424');
});

test('GET /apis/groups/:id returns group', async () => {
	if (!testGroupId) return;
	const res = await api('GET', `/apis/groups/${testGroupId}`, { userToken: master.userToken });
	expect(res.status).toBe(200);
	expect(res.body.data.key).toBe('test-group');
});

test('PUT /apis/groups/:id updates group', async () => {
	if (!testGroupId) return;
	const res = await api('PUT', `/apis/groups/${testGroupId}`, { userToken: master.userToken, body: { name: 'Updated Group' } });
	expect(res.status).toBe(200);
	expect(res.body.data.name).toBe('Updated Group');
});

test('DELETE /apis/groups/:id soft-deletes', async () => {
	if (!testGroupId) return;
	const res = await api('DELETE', `/apis/groups/${testGroupId}`, { userToken: master.userToken });
	expect(res.status).toBe(200);
	const getRes = await api('GET', `/apis/groups/${testGroupId}`, { userToken: master.userToken });
	expect(getRes.body.is_error).toBe(true);
});

// ── Permissions ──

test('GET /apis/permissions lists all', async () => {
	const res = await api('GET', '/apis/permissions', { userToken: master.userToken });
	expect(res.status).toBe(200);
	expect(res.body.data.length).toBeGreaterThan(30);
	expect(res.body.data.some(p => p.key === 'handshake')).toBe(true);
});

test('POST /apis/permissions creates a permission', async () => {
	const res = await api('POST', '/apis/permissions', {
		userToken: master.userToken,
		body: { name: 'Test Perm', description: 'Testing', path: '/apis/test', method: 'GET', type: ['Users'], key: 'test.perm' },
	});
	expect(res.status).toBe(200);
	expect(res.body.data.key).toBe('test.perm');
	testPermId = res.body.data._id || res.body.data.id;
});

test('POST /apis/permissions requires fields', async () => {
	const res = await api('POST', '/apis/permissions', { userToken: master.userToken, body: { name: 'Incomplete' } });
	expect(res.body.code).toBe('1424');
});

test('GET /apis/permissions/:id returns permission', async () => {
	if (!testPermId) return;
	const res = await api('GET', `/apis/permissions/${testPermId}`, { userToken: master.userToken });
	expect(res.status).toBe(200);
	expect(res.body.data.key).toBe('test.perm');
});

test('PUT /apis/permissions/:id updates permission', async () => {
	if (!testPermId) return;
	const res = await api('PUT', `/apis/permissions/${testPermId}`, { userToken: master.userToken, body: { name: 'Updated Perm' } });
	expect(res.status).toBe(200);
	expect(res.body.data.name).toBe('Updated Perm');
});

test('DELETE /apis/permissions/:id soft-deletes', async () => {
	if (!testPermId) return;
	const res = await api('DELETE', `/apis/permissions/${testPermId}`, { userToken: master.userToken });
	expect(res.status).toBe(200);
	const getRes = await api('GET', `/apis/permissions/${testPermId}`, { userToken: master.userToken });
	expect(getRes.body.is_error).toBe(true);
});
