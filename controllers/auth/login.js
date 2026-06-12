/**
 * Authenticate user with email and password.
 * Checks account lockout, verifies bcrypt hash, handles TOTP 2FA.
 * Returns full tokens or temp_token if 2FA is enabled.
 * @param {object} details - { email, password, ip?, agent? }
 * @returns {Promise<object>} User data with tokens (or requires_2fa flag)
 * @throws 1424 - Missing fields
 * @throws 1432 - User not found
 * @throws 1434 - Invalid password
 * @throws 1460 - No password set
 * @throws 1461 - Account locked
 */
import users from '../../modules/user.js';
import compareHash from '../../addons/strings/compare_hash.js';
import createToken from '../tokens/create.js';
import moment from 'moment';

export default async (details) => {
	// ─────────────────────────────────────────────
	// Step 1: Validate required input fields
	// Both email and password must be provided
	// ─────────────────────────────────────────────
	if (!details.email || !details.password) {
		throw new Error('1424'); // 1424 = Missing required parameters (email or password)
	}

	// ─────────────────────────────────────────────
	// Step 2: Look up the user by email (case-insensitive)
	// Also populate the user's group and its permissions
	// for RBAC — the login response includes group info
	// so the frontend knows what the user can access
	// ─────────────────────────────────────────────
	const user = await users.findOne({
		email: details.email.toLowerCase(),
		is_deleted: false, // Exclude soft-deleted accounts
	}).populate({
		path: 'group',
		populate: { path: 'permissions', model: 'permissions' },
	});

	// 1432 = User not found (wrong email or account deleted)
	if (!user) {
		throw new Error('1432');
	}

	// 1450 = Account is deactivated by admin
	if (!user.is_active) {
		throw new Error('1450');
	}

	// ─────────────────────────────────────────────
	// Step 3: Check account lockout
	// After N failed login attempts, the account is locked
	// for a configurable duration (default: 10 minutes)
	// ─────────────────────────────────────────────
	// 1461 = Account locked due to too many failed attempts
	if (user.lockout_until && new Date(user.lockout_until) > new Date()) {
		throw new Error('1461');
	}

	// ─────────────────────────────────────────────
	// Step 4: Verify password
	// If the user registered via OTP only, they may not have
	// a password set — in that case they can't use password login
	// ─────────────────────────────────────────────
	// 1460 = No password set for this account (OTP-registered users)
	if (!user.password) {
		throw new Error('1460');
	}

	// bcrypt.compare() checks the plaintext password against
	// the stored bcrypt hash. This is async and returns boolean.
	const isValid = await compareHash(details.password, user.password);

	if (!isValid) {
		// ─────────────────────────────────────────
		// Failed attempt: increment counter and check lockout
		// ─────────────────────────────────────────
		user.failed_login_attempts = (user.failed_login_attempts || 0) + 1;

		const maxAttempts = parseInt(global.configuration.failed_to_login.max_attempts) || 10;
		if (user.failed_login_attempts >= maxAttempts) {
			const duration = parseInt(global.configuration.failed_to_login.lockout_duration) || 10;
			const unit = global.configuration.failed_to_login.lockout_duration_unit || 'minutes';
			user.lockout_until = moment().add(duration, unit).toDate();
		}

		await user.save();
		throw new Error('1434'); // 1434 = Invalid password (generic, doesn't reveal which field is wrong)
	}

	// ─────────────────────────────────────────────
	// Step 5: Successful login — reset lockout counters
	// and update the last_login timestamp
	// ─────────────────────────────────────────────
	user.failed_login_attempts = 0;
	user.lockout_until = null;
	user.last_login = new Date();
	await user.save();

	// ─────────────────────────────────────────────
	// Step 6: Check if TOTP 2FA is enabled
	// If yes, we don't issue the final token yet.
	// Instead we issue a short-lived temp_token that
	// can only be used for the 2FA verification endpoint.
	// This is a "partial login" — the user must complete
	// the second factor to get real access tokens.
	// ─────────────────────────────────────────────
	if (user.totp?.enabled === true) {
		const totpToken = await createToken({
			_id: user._id,
			type: 'users',
			ip: details.ip,
			agent: details.agent,
		});

		return {
			requires_2fa: true,
			temp_token: totpToken.access_token,
			message: '2FA code required. Use /apis/auth/2fa/login to complete.',
		};
	}

	// ─────────────────────────────────────────────
	// Step 7: Generate final access + refresh tokens
	// and return user data with the tokens and group info
	// ─────────────────────────────────────────────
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
