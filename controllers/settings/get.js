/**
 * Settings: get.
 * @module controllers/settings/get
 */
export default async () => {
	return {
		name: global.configuration.name,
		description: global.configuration.description,
		mode: global.configuration.mode,
		version: global.configuration.version,
		powered_by: global.configuration.powered_by,
		otp_enabled: (global.configuration.otp?.used_for?.length || 0) > 0,
	};
};
