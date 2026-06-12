/**
 * User model.
 * Fields: email (unique), password (bcrypt), group (RBAC), totp (2FA),
 * failed_login_attempts, lockout_until, is_email_verified, is_active.
 * @module modules/user
 */
import mongoose from 'mongoose';

// ─────────────────────────────────────────────
// User Schema: Core identity model.
// - email: Unique identifier, lowercase, trimmed.
// - password: bcrypt hashed, min 8 chars with complexity.
// - group: ObjectId reference to RBAC group.
// - totp: TOTP 2FA configuration (secret, enabled, setup_at).
// - failed_login_attempts / lockout_until: Account lockout.
// - Audit fields: created_details, updated_details, deleted_details.
// ─────────────────────────────────────────────
const user = new mongoose.Schema({
	email: {
		type: String,
		required: [true, '1470'],
		unique: true,
		lowercase: true,
		trim: true,
	},

	password: {
		type: String,
		required: false,
	},

	full_name: {
		type: String,
		required: [true, '1472'],
		trim: true,
	},

	phone: {
		type: String,
		default: '',
		trim: true,
	},

	profile_image: {
		type: String,
		default: null,
	},

	about: {
		type: String,
		default: '',
	},

	group: {
		type: mongoose.Schema.Types.ObjectId,
		ref: 'groups',
		required: [true, '1474'],
	},

	is_email_verified: {
		type: Boolean,
		default: false,
	},

	is_active: {
		type: Boolean,
		default: true,
	},

	last_login: {
		type: Date,
		default: null,
	},

	failed_login_attempts: {
		type: Number,
		default: 0,
	},

	lockout_until: {
		type: Date,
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

	updated_details: {
		type: [
			{
				when: { type: Date, default: Date.now },
				who: { type: mongoose.Schema.Types.ObjectId, ref: 'users' },
				what: { type: mongoose.Schema.Types.Mixed, default: null },
				was: { type: mongoose.Schema.Types.Mixed, default: null },
			},
		],
	},

	deleted_details: {
		type: {
			when: { type: Date, default: Date.now },
			who: { type: mongoose.Schema.Types.ObjectId, ref: 'users' },
		},
	},
});

user.index({ email: 1 }, { unique: true });
user.index({ group: 1 });
user.index({ is_deleted: 1, is_active: 1 });

export default mongoose.model('users', user);
