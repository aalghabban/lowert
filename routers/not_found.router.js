/**
 * Router: Not_Found.
 * Route definitions with inline async handlers.
 * Auto-loaded by web_server.js on startup.
 * @module routers/not_found.router
 */
import express from 'express';
import getMessageByCode from '../addons/get_message_by_code.js';

const router = express.Router();

router.use(async (req, res) => {
	const message = await getMessageByCode('0000');

	res.status(message.http_code).send(message);
});

export default router;
