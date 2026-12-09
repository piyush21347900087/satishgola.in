const express = require('express');
const path = require('path');
const { requireAuth } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

const router = express.Router();

router.post('/', requireAuth, upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }
  const folder = (req.query.folder || 'general').replace(/[^a-zA-Z0-9_-]/g, '');
  const relativePath = `/uploads/${folder}/${req.file.filename}`;
  res.status(201).json({
    url: relativePath,
    filename: req.file.filename,
    originalName: req.file.originalname,
    size: req.file.size,
  });
});

module.exports = router;
