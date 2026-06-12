/**
 * Permission: get_by_id.
 * @module controllers/permissions/get_by_id
 */
import permissions from '../../modules/permission.js';

export default async (id) => {
	return permissions.findById(id);
};
