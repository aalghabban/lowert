/**
 * Application: update.
 * @module controllers/applications/update
 */
import applications from '../../modules/application.js';

export default async (id, updates) => {
	return applications.findByIdAndUpdate(id, { $set: updates }, { new: true });
};
