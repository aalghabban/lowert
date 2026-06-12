/**
 * Retrieve a message template by its error code.
 * Falls back to code '1500' (Internal Server Error) if not found.
 *
 * @param {string} code - Message code (e.g. '1200', '1424', '1500')
 * @returns {Promise<Object>} Message document from the database
 */

import messages from '../modules/message.js';

export default async (code) => {
	let message = await messages.findOne({ code });

	if (!message) {
		message = await messages.findOne({ code: '1500' });
	}

	return message;
};
