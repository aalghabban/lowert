/**
 * Group: create.
 * @module controllers/groups/create
 */
import groups from '../../modules/group.js';

export default async (data) => {
	return new groups(data).save();
};
