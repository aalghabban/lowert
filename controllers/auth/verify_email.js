/**
 * Verify user email with OTP code.
 * @param {object} details - { email, code }
 * @returns {Promise<{message}>}
 * @throws 1424 - Missing fields
 * @throws 1432 - User not found
 * @throws 1433 - No active OTP
 * @throws 1434 - Invalid code
 * @throws 1435 - Expired code
 */
import users from '../../modules/user.js';
import getByUserUsedFor from '../otps/get_by_user_usedfor.js';
import compareHash from '../../addons/strings/compare_hash.js';

export default async (details) => {
	if (!details.email || !details.code) {
		throw new Error('1424');
	}

	const user = await users.findOne({
		email: details.email.toLowerCase(),
		is_deleted: false,
	});

	if (!user) {
		throw new Error('1432');
	}

	if (user.is_email_verified) {
		return { message: 'Email already verified' };
	}

	const otp = await getByUserUsedFor({
		user,
		used_for: 'verify_email',
	});

	if (!otp) {
		throw new Error('1433');
	}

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

	otp.is_used = true;
	otp.used_when = Date.now();
	await otp.save();

	user.is_email_verified = true;
	await user.save();

	return { message: 'Email verified successfully' };
};
