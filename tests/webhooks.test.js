/**
 * Webhooks Integration Tests
 */
import { setupTestEnvironment, seedDatabase } from './setup.js';
import { createTestServer, api, loginAsMaster } from './helpers.js';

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

let testWebhookId;

test('POST /apis/webhooks creates a webhook', async () => {
	const res = await api('POST', '/apis/webhooks', {
		userToken: master.userToken,
		body: {
			name: 'Test Webhook',
			url: 'https://example.com/webhook',
			events: ['user.login', 'user.registered'],
			secret: 'whsec_test',
			retry_count: 2,
		},
	});
	expect(res.status).toBe(200);
	expect(res.body.data.name).toBe('Test Webhook');
	expect(res.body.data.events).toContain('user.login');
	testWebhookId = res.body.data._id || res.body.data.id;
});

test('POST /apis/webhooks rejects invalid event', async () => {
	const res = await api('POST', '/apis/webhooks', {
		userToken: master.userToken,
		body: { name: 'Bad', url: 'https://x.com', events: ['invalid.event'] },
	});
	expect(res.body.is_error).toBe(true);
});

test('POST /apis/webhooks rejects missing fields', async () => {
	const res = await api('POST', '/apis/webhooks', {
		userToken: master.userToken,
		body: { name: 'Incomplete' },
	});
	expect(res.body.code).toBe('1424');
});

test('GET /apis/webhooks lists user webhooks', async () => {
	const res = await api('GET', '/apis/webhooks', { userToken: master.userToken });
	expect(res.status).toBe(200);
	expect(Array.isArray(res.body.data)).toBe(true);
	expect(res.body.data.length).toBe(1);
});

test('GET /apis/webhooks/:id returns webhook', async () => {
	if (!testWebhookId) return;
	const res = await api('GET', `/apis/webhooks/${testWebhookId}`, { userToken: master.userToken });
	expect(res.status).toBe(200);
	expect(res.body.data.name).toBe('Test Webhook');
});

test('PUT /apis/webhooks/:id updates webhook', async () => {
	if (!testWebhookId) return;
	const res = await api('PUT', `/apis/webhooks/${testWebhookId}`, {
		userToken: master.userToken,
		body: { name: 'Updated Webhook', is_active: false },
	});
	expect(res.status).toBe(200);
	expect(res.body.data.name).toBe('Updated Webhook');
	expect(res.body.data.is_active).toBe(false);
});

test('Cannot access another user webhook', async () => {
	const email = `wh_${Date.now()}@test.com`;
	const reg = await api('POST', '/apis/auth/register', { appToken: master.appToken, body: { email, password: 'Test@123', full_name: 'WH' } });
	const token = reg.body.data.token.access_token;

	if (!testWebhookId) return;
	const res = await api('GET', `/apis/webhooks/${testWebhookId}`, { userToken: token });
	expect(res.body.is_error).toBe(true);
	expect(res.body.code).toBe('1448');
});

test('DELETE /apis/webhooks/:id soft-deletes', async () => {
	if (!testWebhookId) return;
	const res = await api('DELETE', `/apis/webhooks/${testWebhookId}`, { userToken: master.userToken });
	expect(res.status).toBe(200);

	const getRes = await api('GET', `/apis/webhooks/${testWebhookId}`, { userToken: master.userToken });
	expect(getRes.body.is_error).toBe(true);
});
