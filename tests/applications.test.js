/**
 * Applications Integration Tests
 */
import { setupTestEnvironment, seedDatabase } from './setup.js';
import { createTestServer, api, loginAsMaster } from './helpers.js';

let cleanup, server, master, testAppId;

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

test('POST /apis/applications creates an app', async () => {
	const res = await api('POST', '/apis/applications', {
		userToken: master.userToken,
		body: { name: 'Test App', description: 'Testing', group_key: 'developers' },
	});
	expect(res.status).toBe(200);
	expect(res.body.data.name).toBe('Test App');
	expect(res.body.data.credentials.length).toBe(1);
	expect(res.body.data.credentials[0].key).toBeDefined();
	testAppId = res.body.data._id || res.body.data.id;
});

test('GET /apis/applications lists apps', async () => {
	const res = await api('GET', '/apis/applications', { userToken: master.userToken });
	expect(res.status).toBe(200);
	expect(Array.isArray(res.body.data)).toBe(true);
	expect(res.body.data.length).toBeGreaterThanOrEqual(2);
});

test('GET /apis/applications/:id returns app', async () => {
	if (!testAppId) return;
	const res = await api('GET', `/apis/applications/${testAppId}`, { userToken: master.userToken });
	expect(res.status).toBe(200);
	expect(res.body.data.name).toBe('Test App');
});

test('PUT /apis/applications/:id updates app', async () => {
	if (!testAppId) return;
	const res = await api('PUT', `/apis/applications/${testAppId}`, { userToken: master.userToken, body: { name: 'Updated App' } });
	expect(res.status).toBe(200);
	expect(res.body.data.name).toBe('Updated App');
});

test('POST /apis/applications/:id/regenerate creates new credentials', async () => {
	if (!testAppId) return;
	const res = await api('POST', `/apis/applications/${testAppId}/regenerate`, { userToken: master.userToken });
	expect(res.status).toBe(200);
	expect(res.body.data.credentials.key).toBeDefined();
	expect(res.body.data.credentials.secret).toBeDefined();
});

test('PATCH /apis/applications/:id/status toggles', async () => {
	if (!testAppId) return;
	const res = await api('PATCH', `/apis/applications/${testAppId}/status`, { userToken: master.userToken });
	expect(res.status).toBe(200);
	expect(res.body.data.is_active).toBe(false);

	const res2 = await api('PATCH', `/apis/applications/${testAppId}/status`, { userToken: master.userToken });
	expect(res2.body.data.is_active).toBe(true);
});

test('DELETE /apis/applications/:id soft-deletes', async () => {
	if (!testAppId) return;
	const res = await api('DELETE', `/apis/applications/${testAppId}`, { userToken: master.userToken });
	expect(res.status).toBe(200);

	const getRes = await api('GET', `/apis/applications/${testAppId}`, { userToken: master.userToken });
	expect(getRes.body.is_error).toBe(true);
});
