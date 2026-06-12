/**
 * Permission: create.
 * @module controllers/permissions/create
 */
import permissions from '../../modules/permission.js';

export default async (data) => {
	return new permissions(data).save();
};
