/**
 * Permission: get_by_path_and_method.
 * @module controllers/permissions/get_by_path_and_method
 */
import permissions from '../../modules/permission.js';

export default async (path, method) => {
	return permissions.findOne({ path: path, method: method, is_deleted: false });
};
