/**
 * Group: init.
 * @module controllers/groups/init
 */
import groups from '../../modules/group.js';
import permissionsGetByKey from '../permissions/get_by_key.js';
import getByKey from './get_by_key.js';

export default async () => {
	let groupsList = global.init.groups;

	for (let i = 0; i < groupsList.length; i++) {
		let currentGroup = groupsList[i];
		let existingGroup = await getByKey(currentGroup.key);

		if (existingGroup === null) {
			// Create new group with resolved permission references
			let permissionKeys = currentGroup.permissions;
			currentGroup.permissions = [];

			for (let p = 0; p < permissionKeys.length; p++) {
				let permission = await permissionsGetByKey(permissionKeys[p]);
				if (permission) {
					currentGroup.permissions.push(permission._id);
				}
			}

			await new groups(currentGroup).save();
		} else {
			// Update existing group with new permissions only
			let permissionKeys = currentGroup.permissions;
			for (let p = 0; p < permissionKeys.length; p++) {
				let permission = await permissionsGetByKey(permissionKeys[p]);
				if (permission) {
					let exists = existingGroup.permissions.find(
						(x) => x._id.toString() === permission._id.toString(),
					);
					if (!exists) {
						existingGroup.permissions.push(permission._id);
						await existingGroup.save();
					}
				}
			}
		}
	}
};
