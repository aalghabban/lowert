/**
 * Messages: get_by_code.
 * @module controllers/messages/get_by_code
 */
import messages from '../../modules/message.js';

export default async (code) => {
	return messages.findOne({ code });
};
