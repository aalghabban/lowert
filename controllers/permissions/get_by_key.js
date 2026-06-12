/**
 * Permission: get_by_key.
 * @module controllers/permissions/get_by_key
 */
import permissions from '../../modules/permission.js';

export default async (key) => {
	return permissions.findOne({ key: key, is_deleted: false });
};
