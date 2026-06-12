/**
 * Permission: get.
 * @module controllers/permissions/get
 */
import permissions from '../../modules/permission.js';

export default async () => {
	return permissions.find({ is_deleted: false, is_listed: true });
};
