/**
 * Seed the master user from env configuration.
 * Only creates if no master user exists yet.
 */
import users from '../../modules/user.js';
import saltPassword from '../../addons/strings/salt_password.js';
import isMasterExist from './is_master_exist.js';
import getByKey from '../groups/get_by_key.js';

export default async () => {
	if ((await isMasterExist()) === false) {
		let salted = await saltPassword(global.configuration.masters.users.password);
		let masterGroup = await getByKey('master');

		await new users({
			email: global.configuration.masters.users.email,
			password: salted.password,
			full_name: global.configuration.masters.users.full_name,
			name: global.configuration.masters.users.name,
			phone: global.configuration.masters.users.phone,
			group: masterGroup._id,
			is_email_verified: true,
			is_active: true,
		}).save();
	}
};
