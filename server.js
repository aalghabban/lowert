/**
 * Application entry point.
 * Connects to MongoDB → seeds default data → starts web server.
 * Controllers initialized in order: permissions → groups →
 * applications → users → messages.
 * @param {boolean} [startWebServer=true] - Whether to start Express
 */
import './addons/bootstrap.js';
import connect from './addons/connect.js';
import webServer from './addons/web_server.js';

// Controllers (init/seed)
import initPermissions from './controllers/permissions/init.js';
import initGroups from './controllers/groups/init.js';
import initApplications from './controllers/applications/init.js';
import initUsers from './controllers/users/init.js';
import initMessages from './controllers/messages/init.js';

/**
 * Initialize Lowert: connect to database, seed default data, start web server.
 * @param {boolean} startWebServer - Whether to start the Express server
 */
export default async (startWebServer = true) => {
	try {
		await connect();

		if (startWebServer === true) {
			console.log('📦 Initializing default data...');
			await initPermissions();
			console.log('✅ Permissions initialized');
			await initGroups();
			console.log('✅ Groups initialized');
			await initApplications();
			console.log('✅ Applications initialized');
			await initUsers();
			console.log('✅ Users initialized');
			await initMessages();
			console.log('✅ Messages initialized');

			await webServer();
		}
	} catch (err) {
		console.error('❌ Failed to initialize:', err.message);
		process.exit(1);
	}
};
