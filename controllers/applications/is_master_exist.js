/**
 * Application: is_master_exist.
 * @module controllers/applications/is_master_exist
 */
import applications from '../../modules/application.js';

export default async () => {
	const app = await applications.findOne({
		name: global.configuration.masters.applications.name,
		is_deleted: false,
	});

	return app !== null;
};
