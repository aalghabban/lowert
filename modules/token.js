/**
 * Token (session) model.
 * Stores JWT access/refresh tokens with identity reference.
 * Supports multi-login control via is_active flag.
 * @module modules/token
 */
import mongoose from 'mongoose';

// ─────────────────────────────────────────────
// Token Schema: JWT session management.
// - identity: ObjectId reference to user or application.
// - type: 'applications' or 'users' — determines token tier.
// - access_token: Array holding current access JWT strings.
// - refresh_token: Single refresh JWT for token renewal.
// - is_active: Flag; set to false on logout or re-login.
// ─────────────────────────────────────────────
const schema = new mongoose.Schema({
	identity: {
		type: mongoose.Schema.Types.ObjectId,
		required: [true, '1470'],
	},

	type: {
		type: String,
		enum: ['applications', 'users'],
		required: [true, '1471'],
	},

	access_token: [mongoose.Schema.Types.Mixed],

	refresh_token: {
		type: String,
		required: [true, '1473'],
	},

	refresh_token_expired: {
		type: String,
		required: [true, '1474'],
	},

	access_token_expired: {
		type: String,
		required: [true, '1475'],
	},

	is_active: {
		type: Boolean,
		default: true,
	},

	is_used: {
		type: Boolean,
		default: false,
	},

	when_used: {
		type: Date,
		default: null,
	},

	ip: {
		type: String,
		default: null,
	},

	agent: {
		type: String,
		default: null,
	},

	is_deleted: {
		type: Boolean,
		default: false,
	},

	created_details: {
		when: { type: Date, default: Date.now },
		who: { type: mongoose.Schema.Types.ObjectId, ref: 'users' },
	},
});

schema.index({ identity: 1, type: 1 });
schema.index({ access_token: 1 });
schema.index({ is_active: 1, 'created_details.when': -1 });

export default mongoose.model('tokens', schema);
