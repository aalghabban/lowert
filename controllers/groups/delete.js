/**
 * Group: delete.
 * @module controllers/groups/delete
 */
import groups from '../../modules/group.js';

export default async (id) => {
	return groups.findByIdAndUpdate(id, { $set: { is_deleted: true } }, { new: true });
};
