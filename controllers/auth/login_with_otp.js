/**
 * Verify OTP code and complete passwordless login.
 * Validates OTP match + expiration, marks as used,
 * updates last_login, generates auth tokens.
 * @param {object} details - { email, code, ip?, agent? }
 * @returns {Promise<object>} User data with tokens
 * @throws 1432 - User not found
 * @throws 1433 - No active OTP
 * @throws 1434 - Invalid code
 * @throws 1435 - Expired code
 */
import users from '../../modules/user.js';
import getByUserUsedFor from '../otps/get_by_user_usedfor.js';
import compareHash from '../../addons/strings/compare_hash.js';
import createToken from '../tokens/create.js';

export default async (details) => {
	// Both email and OTP code are required for verification
	if (!details.email || !details.code) {
		throw new Error('1424'); // 1424 = Missing email or code
	}

	const user = await users.findOne({
		email: details.email.toLowerCase(),
		is_deleted: false,
	}).populate({
		path: 'group',
		populate: { path: 'permissions', model: 'permissions' },
	});

	if (!user) {
		throw new Error('1432');
	}

	if (!user.is_active) {
		throw new Error('1450');
	}

	// Find the most recent unused OTP for login
	const otp = await getByUserUsedFor({
		user: user,
		used_for: 'login',
	});

	// 1433 = No active OTP found (user didn't request one or it expired)
	if (!otp) {
		throw new Error('1433');
	}

	// ─────────────────────────────────────────────
	// OTP Verification Logic:
	// In development mode, the code '333333' is always accepted
	// (configured via DEFAULT_OTP in .env). This allows testing
	// without actually receiving emails.
	// In production, each OTP is bcrypt-hashed and compared,
	// and must not be expired.
	// ─────────────────────────────────────────────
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

	// Update user
	user.last_login = new Date();
	if (!user.is_email_verified) {
		user.is_email_verified = true;
	}
	await user.save();

	const token = await createToken({
		_id: user._id,
		type: 'users',
		ip: details.ip,
		agent: details.agent,
	});

	return {
		id: user._id,
		email: user.email,
		full_name: user.full_name,
		phone: user.phone || '',
		profile_image: user.profile_image,
		about: user.about || '',
		token: token,
		group: user.group,
	};
};
