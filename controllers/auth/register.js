/**
 * Register a new user account.
 * Validates input, checks for duplicates, hashes password,
 * creates user document, and generates auth tokens.
 * @param {object} details - { email, password, full_name, phone }
 * @returns {Promise<{id, email, full_name, token}>}
 * @throws 1424 - Missing required fields
 * @throws 1425 - Email already registered
 * @throws 1462 - Weak password
 */
import users from '../../modules/user.js';
import getByKey from '../groups/get_by_key.js';
import createToken from '../tokens/create.js';
import saltPassword from '../../addons/strings/salt_password.js';

export default async (details) => {
	// Validate required fields: email, password, and full_name must all be provided
	if (!details.email || !details.password || !details.full_name) {
		throw new Error('1424'); // 1424 = Missing required parameters
	}

	// Check if user already exists
	// Check for duplicate email before creating the account
	const existingUser = await users.findOne({
		email: details.email.toLowerCase(),
		is_deleted: false,
	});

	if (existingUser) {
		throw new Error('1425'); // 1425 = Email already registered
	}

	// Validate password strength
	// Enforce password policy: min 8 chars, upper+lower+number+special character
	// The regex is configured in config.json under password.regex
	const passwordRegex = new RegExp(global.configuration.password.regex);
	if (!passwordRegex.test(details.password)) {
		throw new Error('1462'); // 1462 = Password does not meet security requirements
	}

	// Get default group for new users
	// Assign the new user to the 'consumers' group by default
	// This gives them basic permissions like profile management
	let group = await getByKey('consumers');
	if (!group) {
		throw new Error('1450'); // 1450 = Default group not found (RBAC misconfiguration)
	}

	// Hash password
	const salted = await saltPassword(details.password);

	// Create user
	const user = await new users({
		email: details.email.toLowerCase(),
		password: salted.password,
		full_name: details.full_name,
		phone: details.phone || '',
		group: group._id,
		is_active: true,
	}).save();

	// Generate tokens
	const token = await createToken({ _id: user._id, type: 'users' });

	return {
		id: user._id,
		email: user.email,
		full_name: user.full_name,
		token: token,
	};
};
