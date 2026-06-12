/**
 * Check if the master admin user already exists in the database.
 * @returns {Promise<boolean>}
 */
import users from '../../modules/user.js';

export default async () => {
	const user = await users.findOne({
		email: global.configuration.masters.users.email.toLowerCase(),
		is_deleted: false,
	});

	return user !== null;
};
