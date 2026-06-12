/**
 * Group: get_by_id.
 * @module controllers/groups/get_by_id
 */
import groups from '../../modules/group.js';

export default async (id) => {
	return groups.findById(id).populate('permissions');
};
