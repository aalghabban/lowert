/**
 * Generals: upload.
 * @module controllers/generals/upload
 */
import multer from 'multer';
import path from 'path';
import { v4 } from 'uuid';
import fs from 'fs';

const storage = multer.diskStorage({
	destination: (req, file, cb) => {
		const uploadDir = './uploads';
		if (!fs.existsSync(uploadDir)) {
			fs.mkdirSync(uploadDir, { recursive: true });
		}
		cb(null, uploadDir);
	},
	filename: (req, file, cb) => {
		const ext = path.extname(file.originalname);
		const name = `${v4()}${ext}`;
		cb(null, name);
	},
});

const upload = multer({
	storage,
	limits: { fileSize: 10 * 1024 * 1024 },
}).single('file');

export default async (req) => {
	return new Promise((resolve, reject) => {
		upload(req, {}, (err) => {
			if (err) {
				reject(new Error('1463'));
				return;
			}
			if (!req.file) {
				reject(new Error('1464'));
				return;
			}
			resolve({
				filename: req.file.filename,
				originalname: req.file.originalname,
				size: req.file.size,
				mimetype: req.file.mimetype,
				url: `/uploads/${req.file.filename}`,
			});
		});
	});
};
