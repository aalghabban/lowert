/**
 * Reset password using OTP verification.
 * Validates the reset code, hashes the new password, saves.
 * @param {object} details - { email, code, new_password }
 * @returns {Promise<{message}>}
 * @throws 1424 - Missing fields
 * @throws 1432 - User not found
 * @throws 1433 - No active OTP
 * @throws 1434 - Invalid code
 * @throws 1435 - Expired code
 * @throws 1462 - Weak password
 */
import users from '../../modules/user.js';
import getByUserUsedFor from '../otps/get_by_user_usedfor.js';
import compareHash from '../../addons/strings/compare_hash.js';
import saltPassword from '../../addons/strings/salt_password.js';

export default async (details) => {
	// All three fields are required: email identifies the account,
	// code verifies ownership, new_password is what we'll save
	if (!details.email || !details.code || !details.new_password) {
		throw new Error('1424'); // 1424 = Missing required reset fields
	}

	const user = await users.findOne({
		email: details.email.toLowerCase(),
		is_deleted: false,
	});

	if (!user) {
		throw new Error('1432');
	}

	// Enforce password policy on the new password too
	// Even though they verified via OTP, we still need a strong password
	const passwordRegex = new RegExp(global.configuration.password.regex);
	if (!passwordRegex.test(details.new_password)) {
		throw new Error('1462'); // 1462 = Weak password
	}

	const otp = await getByUserUsedFor({
		user: user,
		used_for: 'reset_password',
	});

	if (!otp) {
		throw new Error('1433');
	}

	// Verify OTP
	if (details.code !== global.configuration.otp.default_code) {
		const isValid = await compareHash(details.code, otp.code);
		if (!isValid) {
			throw new Error('1434');
		}

		if (otp.expiration_date < Date.now()) {
			otp.is_expired = true;
			await otp.save();
			throw new Error('1435');
		}
	}

	// Mark OTP as used
	otp.is_used = true;
	otp.used_when = Date.now();
	await otp.save();

	// Update password
	const salted = await saltPassword(details.new_password);
	user.password = salted.password;
	await user.save();

	return {
		message: 'Password reset successfully',
	};
};
