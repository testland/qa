const express = require('express');
const multer = require('multer');
const { requireLogin } = require('../../auth/middleware');
const { MAX_UPLOAD_BYTES } = require('../../crypto');
const avatarStore = require('../../storage/avatarStore');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_UPLOAD_BYTES } });

const ALLOWED = ['image/png', 'image/jpeg', 'image/gif', 'image/svg+xml'];

router.post('/account/avatar', requireLogin, upload.single('photo'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'no_file' });
  if (!ALLOWED.includes(req.file.mimetype)) {
    return res.status(415).json({ error: 'unsupported_type' });
  }
  const url = await avatarStore.save(req.user.id, req.file);
  res.status(201).json({ avatarUrl: url });
});

router.delete('/account/avatar', requireLogin, async (req, res) => {
  await avatarStore.remove(req.user.id);
  res.status(204).end();
});

module.exports = router;
