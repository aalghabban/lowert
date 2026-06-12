/**
 * Application: delete.
 * @module controllers/applications/delete
 */
import applications from '../../modules/application.js';

export default async (id) => {
	return applications.findByIdAndUpdate(id, { $set: { is_deleted: true } }, { new: true });
};
