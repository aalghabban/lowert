/**
 * Request password reset. Generates a reset OTP sent via email.
 * @param {object} details - { email }
 * @returns {Promise<{user, email}>}
 * @throws 1424 - Missing email
 * @throws 1432 - User not found
 */
import users from '../../modules/user.js';
import createOtp from '../otps/create.js';

export default async (details) => {
	// Email is required to send the password reset code
	if (!details.email) {
		throw new Error('1424'); // 1424 = Missing email
	}

	const user = await users.findOne({
		email: details.email.toLowerCase(),
		is_deleted: false,
	});

	// 1432 = User not found — we don't reveal this to the client
	// Actually we do throw it here, but the service layer catches
	// it and returns a generic success message for security reasons.
	if (!user) {
		throw new Error('1432');
	}

	const otp = await createOtp({
		user: user,
		used_for: 'reset_password',
	});

	return {
		user: user._id,
		email: user.email,
	};
};
