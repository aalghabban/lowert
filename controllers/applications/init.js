/**
 * Application: init.
 * @module controllers/applications/init
 */
import create from './create.js';
import saltPassword from '../../addons/strings/salt_password.js';
import isMasterExist from './is_master_exist.js';
import getByKey from '../groups/get_by_key.js';

export default async () => {
	const saltedSecret = await saltPassword(global.configuration.masters.applications.secret);

	if ((await isMasterExist()) === false) {
		await create({
			name: global.configuration.masters.applications.name,
			group: (await getByKey('master'))._id,
			description: global.configuration.masters.applications.description,
			logo: null,
			is_deleted: false,
			credentials: [
				{
					key: global.configuration.masters.applications.key,
					secret: saltedSecret.password,
				},
			],
		});
	}
};
