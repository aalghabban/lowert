/**
 * Messages: init.
 * @module controllers/messages/init
 */
import messages from '../../modules/message.js';

export default async () => {
	const messageList = global.messages || [];
	for (const message of messageList) {
		const existing = await messages.findOne({ code: message.code });
		if (!existing) {
			await new messages(message).save();
		}
	}
};
