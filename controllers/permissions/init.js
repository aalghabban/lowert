/**
 * Permission: init.
 * @module controllers/permissions/init
 */
import permissions from '../../modules/permission.js';
import getByKey from './get_by_key.js';

export default async () => {
	let permissionsList = global.init.permissions;

	for (let i = 0; i < permissionsList.length; i++) {
		let existing = await getByKey(permissionsList[i].key);
		if (existing === null) {
			await new permissions(permissionsList[i]).save();
		}
	}
};
