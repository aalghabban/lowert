/**
 * Settings: get_version.
 * @module controllers/settings/get_version
 */
export default async () => {
	return {
		version: global.configuration.version,
		powered_by: global.configuration.powered_by,
	};
};
