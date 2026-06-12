/**
 * Webhook subscription model.
 * Stores URL, subscribed events, HMAC secret, retry config, failure tracking.
 * @module modules/webhook
 */
import mongoose from 'mongoose';

// ─────────────────────────────────────────────
// Webhook Schema: External service notifications.
// - url: Target endpoint to receive POST requests.
// - events: Array of event types to subscribe to.
// - secret: HMAC-SHA256 signing key for payload verification.
// - retry_count: Number of retry attempts on failure.
// - failure_count / last_error: Failure tracking.
// ─────────────────────────────────────────────
const webhook = new mongoose.Schema({
	name: {
		type: String,
		required: [true, '1601'],
	},

	url: {
		type: String,
		required: [true, '1602'],
	},

	events: {
		type: [String],
		required: [true, '1603'],
		// Events: user.login, user.registered, user.password_changed,
		//        user.email_verified, user.2fa_enabled, user.2fa_disabled
		//        app.created, app.deleted
	},

	secret: {
		type: String,
		default: null,
	},

	headers: {
		type: mongoose.Schema.Types.Mixed,
		default: {},
	},

	owner: {
		type: mongoose.Schema.Types.ObjectId,
		ref: 'users',
		required: true,
	},

	is_active: {
		type: Boolean,
		default: true,
	},

	retry_count: {
		type: Number,
		default: 3,
	},

	last_triggered_at: {
		type: Date,
		default: null,
	},

	last_response_code: {
		type: Number,
		default: null,
	},

	last_error: {
		type: String,
		default: null,
	},

	failure_count: {
		type: Number,
		default: 0,
	},

	is_deleted: {
		type: Boolean,
		default: false,
	},

	created_details: {
		when: { type: Date, default: Date.now },
		who: { type: mongoose.Schema.Types.ObjectId, ref: 'users' },
	},

	updated_details: {
		type: [{
			when: { type: Date, default: Date.now },
			who: { type: mongoose.Schema.Types.ObjectId, ref: 'users' },
			what: { type: mongoose.Schema.Types.Mixed },
			was: { type: mongoose.Schema.Types.Mixed },
		}],
	},

	deleted_details: {
		type: {
			when: { type: Date, default: Date.now },
			who: { type: mongoose.Schema.Types.ObjectId, ref: 'users' },
		},
	},
});

webhook.index({ owner: 1 });
webhook.index({ events: 1 });

export default mongoose.model('webhooks', webhook);
