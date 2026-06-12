/**
 * One-Time Password model.
 * Stores hashed OTP codes with expiration and usage tracking.
 * @module modules/otp
 */
import mongoose from 'mongoose';

// ─────────────────────────────────────────────
// OTP Schema: One-time passwords for verification.
// - user: ObjectId reference to the user.
// - code: bcrypt-hashed OTP code.
// - used_for: Purpose (login, reset_password, verify_email).
// - expiration_date: After this date, the code is invalid.
// ─────────────────────────────────────────────
const schema = new mongoose.Schema({
	user: {
		type: mongoose.Schema.Types.ObjectId,
		ref: 'users',
		required: [true, '1501'],
	},

	code: {
		type: String,
		required: [true, '1502'],
	},

	used_for: {
		type: String,
		enum: ['login', 'verify_email', 'reset_password', 'change_email'],
		required: [true, '1503'],
	},

	is_used: {
		type: Boolean,
		default: false,
	},

	is_expired: {
		type: Boolean,
		default: false,
	},

	expiration_date: {
		type: Date,
		required: [true, '1504'],
	},

	used_when: {
		type: Date,
		default: null,
	},

	created_details: {
		when: { type: Date, default: Date.now },
	},
});

schema.index({ user: 1, used_for: 1 });

export default mongoose.model('otps', schema);
