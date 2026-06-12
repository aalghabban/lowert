/**
 * Module bootstrap.
 * Imports and executes server.js when run directly.
 * Exports the start function for programmatic usage.
 */
import start from './server.js';

// When this module is imported directly via `node index.js`
const isDirectRun = process.argv[1] && (process.argv[1].endsWith('index.js') || process.argv[1].endsWith('lowert'));

if (isDirectRun) {
	start();
}

export default start;
