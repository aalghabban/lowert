/**
 * Permission: delete.
 * @module controllers/permissions/delete
 */
import permissions from '../../modules/permission.js';

export default async (id) => {
	return permissions.findByIdAndUpdate(id, { $set: { is_deleted: true } }, { new: true });
};
