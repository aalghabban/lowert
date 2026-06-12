/**
 * Webhook Dispatcher — fire events to registered webhooks with retry.
 *
 * Usage:
 *   import dispatch from '../addons/webhook_dispatcher.js';
 *   await dispatch('user.login', { email: 'user@example.com', ip: '1.2.3.4' });
 *
 * Supported events:
 *   - user.login
 *   - user.registered
 *   - user.password_changed
 *   - user.email_verified
 *   - user.2fa_enabled
 *   - user.2fa_disabled
 *   - app.created
 *   - app.deleted
 */

import crypto from 'crypto';

const WEBHOOK_EVENTS = [
	'user.login',
	'user.registered',
	'user.password_changed',
	'user.email_verified',
	'user.2fa_enabled',
	'user.2fa_disabled',
	'app.created',
	'app.deleted',
];

/**
 * Fire an event to all active webhooks subscribed to that event.
 * Retries on failure based on each webhook's retry_count.
 *
 * @param {string} event - Event name (e.g. 'user.login')
 * @param {object} payload - Event data to send
 * @returns {Promise<number>} Number of successful deliveries
 */
// ─────────────────────────────────────────────
// Webhook Dispatcher: Fire an event to all active subscribers.
// - Looks up webhooks subscribed to this event
// - Signs payload with HMAC-SHA256 (if secret configured)
// - Retries on failure with exponential backoff
// - Updates failure_count and last_error on the webhook doc
// ─────────────────────────────────────────────
export default async (event, payload) => {
	if (!WEBHOOK_EVENTS.includes(event)) {
		console.warn(`⚠️ Unknown webhook event: ${event}`);
		return 0;
	}

	let webhooksModel;
	try {
		webhooksModel = (await import('../modules/webhook.js')).default;
	} catch {
		return 0; // Module not registered
	}

	const webhooks = await webhooksModel.find({
		events: event,
		is_active: true,
		is_deleted: false,
	});

	if (webhooks.length === 0) return 0;

	let successes = 0;

	for (const wh of webhooks) {
		const body = JSON.stringify({
			event,
			timestamp: new Date().toISOString(),
			data: payload,
		});

		// Compute signature if secret is set
		const signature = wh.secret
			? crypto.createHmac('sha256', wh.secret).update(body).digest('hex')
			: null;

		const headers = {
			'Content-Type': 'application/json',
			'X-Webhook-Event': event,
			'X-Webhook-Signature': signature || '',
			'User-Agent': 'Lowert-Webhook/1.0',
			...wh.headers,
		};

		// Attempt delivery with retries
		let lastError = null;
		for (let attempt = 0; attempt < Math.max(wh.retry_count || 1, 1); attempt++) {
			try {
				const response = await fetch(wh.url, {
					method: 'POST',
					headers,
					body,
					signal: AbortSignal.timeout(10000),
				});

				if (response.ok) {
					wh.last_triggered_at = new Date();
					wh.last_response_code = response.status;
					wh.last_error = null;
					wh.failure_count = 0;
					await wh.save();
					successes++;
					break;
				} else if (attempt < wh.retry_count - 1) {
					// Wait before retry (exponential backoff)
					await new Promise(r => setTimeout(r, 1000 * Math.pow(2, attempt)));
				} else {
					lastError = `HTTP ${response.status}`;
				}
			} catch (err) {
				if (attempt < wh.retry_count - 1) {
					await new Promise(r => setTimeout(r, 1000 * Math.pow(2, attempt)));
				} else {
					lastError = err.message;
				}
			}
		}

		if (lastError) {
			wh.last_error = lastError;
			wh.failure_count = (wh.failure_count || 0) + 1;
			wh.last_triggered_at = new Date();
			await wh.save();
			console.warn(`⚠️ Webhook delivery failed for "${wh.name}": ${lastError}`);
		}
	}

	return successes;
};

/**
 * List all supported webhook event names.
 */
export const SUPPORTED_EVENTS = [...WEBHOOK_EVENTS];
