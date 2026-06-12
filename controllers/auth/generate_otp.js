/**
 * Generate a one-time password for passwordless login.
 * Finds existing user or auto-creates one. Generates OTP
 * (dev override: 333333), stores with expiration.
 * @param {object} details - { email, used_for? }
 * @returns {Promise<{user, email}>}
 */
import users from '../../modules/user.js';
import createOtp from '../otps/create.js';
import getByKey from '../groups/get_by_key.js';

export default async (details) => {
	// Email is required to send the OTP
	if (!details.email) {
		throw new Error('1424'); // 1424 = Missing email
	}

	let user = await users.findOne({
		email: details.email.toLowerCase(),
		is_deleted: false,
	});

	// ─────────────────────────────────────────────
	// Auto-register: If no account exists with this email,
	// we automatically create one. This enables a seamless
	// passwordless onboarding flow — the user just needs
	// an email address to get started.
	// ─────────────────────────────────────────────
	if (!user) {
		const group = await getByKey('consumers');
		if (!group) {
			throw new Error('1450');
		}

		user = await new users({
			email: details.email.toLowerCase(),
			full_name: details.email.split('@')[0],
			group: group._id,
			is_active: true,
			is_email_verified: false,
		}).save();
	}

	const otp = await createOtp({
		user: user,
		used_for: details.used_for || 'login',
	});

	return {
		user: user._id,
		email: user.email,
	};
};
