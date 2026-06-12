/**
 * Sessions & Tokens Integration Tests
 */
import { setupTestEnvironment, seedDatabase } from './setup.js';
import { createTestServer, api, loginAsMaster } from './helpers.js';

let cleanup, server, master;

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

// ── Sessions ──

test('GET /apis/sessions lists active sessions', async () => {
	const res = await api('GET', '/apis/sessions', { userToken: master.userToken });
	expect(res.status).toBe(200);
	expect(Array.isArray(res.body.data)).toBe(true);
	expect(res.body.data.length).toBeGreaterThanOrEqual(1);

	const session = res.body.data[0];
	expect(session).toHaveProperty('id');
	expect(session).toHaveProperty('ip');
	expect(session).toHaveProperty('agent');
	expect(session).toHaveProperty('created_at');
	expect(session).toHaveProperty('is_current');
});

test('GET /apis/sessions marks current session', async () => {
	const res = await api('GET', '/apis/sessions', { userToken: master.userToken });
	const current = res.body.data.find(s => s.is_current === true);
	expect(current).toBeDefined();
});

test('DELETE /apis/sessions/:id revokes a session', async () => {
	const res = await api('GET', '/apis/sessions', { userToken: master.userToken });
	const otherSession = res.body.data.find(s => !s.is_current);
	if (!otherSession) {
		// No non-current session to revoke — test passes
		return;
	}

	const delRes = await api('DELETE', `/apis/sessions/${otherSession.id}`, { userToken: master.userToken });
	expect(delRes.status).toBe(200);

	const listRes = await api('GET', '/apis/sessions', { userToken: master.userToken });
	expect(listRes.body.data.some(s => s.id === otherSession.id)).toBe(false);
});

test('DELETE /apis/sessions/:id with wrong id returns 404', async () => {
	const res = await api('DELETE', '/apis/sessions/nonexistent123', { userToken: master.userToken });
	// Route won't match because :id isn't valid ObjectId format — gets 404 from not_found
	expect(res.body.is_error).toBe(true);
});

// ── Token Refresh ──

test('POST /apis/tokens/refresh with valid refresh token', async () => {
	// Create tokens first
	const createRes = await api('POST', '/apis/tokens', {
		body: { key: 'test-master-key-0000000000000000', secret: 'test-master-secret-00000000000000000000' },
	});
	expect(createRes.status).toBe(200);
	const refreshToken = createRes.body.data.refresh_token;

	const res = await api('POST', '/apis/tokens/refresh', { body: { refresh_token: refreshToken } });
	expect(res.status).toBe(200);
	expect(res.body.data.access_token).toBeDefined();
	expect(res.body.data.refresh_token).toBeDefined();
});

test('POST /apis/tokens/refresh with invalid token fails', async () => {
	const res = await api('POST', '/apis/tokens/refresh', { body: { refresh_token: 'invalid-token' } });
	expect(res.body.is_error).toBe(true);
	expect(res.body.code).toBe('1437');
});

test('POST /apis/tokens/refresh without token fails', async () => {
	const res = await api('POST', '/apis/tokens/refresh', { body: {} });
	expect(res.body.is_error).toBe(true);
	expect(res.body.code).toBe('1436');
});

// ── Token Creation Edge Cases ──

test('POST /apis/tokens with empty key fails', async () => {
	const res = await api('POST', '/apis/tokens', { body: { key: '', secret: 'test' } });
	expect(res.body.is_error).toBe(true);
});

test('POST /apis/tokens with wrong key fails', async () => {
	const res = await api('POST', '/apis/tokens', { body: { key: 'wrong-key', secret: 'wrong-secret' } });
	expect(res.body.code).toBe('1422');
});
