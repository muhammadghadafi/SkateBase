const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');
const { generateError } = require('../utils/helpers');

const AVATAR_DIR = path.join(__dirname, '..', '..', 'uploads', 'avatars');
const AVATAR_URL_PREFIX = '/uploads/avatars';
const MAX_FILE_SIZE = 2 * 1024 * 1024;
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);

const EXT_BY_MIME = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

fs.mkdirSync(AVATAR_DIR, { recursive: true });

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  if (!ALLOWED_MIME.has(file.mimetype)) {
    return cb(generateError('BadRequest', 'Only JPEG, PNG, and WebP images are allowed'));
  }
  cb(null, true);
};

const upload = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
  fileFilter,
});

function detectImageMime(buffer) {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'image/png';
  }
  if (
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

function saveAvatar(buffer, mimeType) {
  const ext = EXT_BY_MIME[mimeType] || '.jpg';
  const filename = `${crypto.randomUUID()}${ext}`;
  const dest = path.join(AVATAR_DIR, filename);
  fs.writeFileSync(dest, buffer);
  return { filename, url: `${AVATAR_URL_PREFIX}/${filename}` };
}

function deleteManagedAvatar(avatarUrl) {
  if (!avatarUrl || typeof avatarUrl !== 'string') return;
  if (!avatarUrl.startsWith(AVATAR_URL_PREFIX + '/')) return;
  const filename = avatarUrl.slice((AVATAR_URL_PREFIX + '/').length);
  if (!/^[A-Za-z0-9._-]+$/.test(filename)) return;
  const filePath = path.join(AVATAR_DIR, filename);
  const resolved = path.resolve(filePath);
  if (!resolved.startsWith(path.resolve(AVATAR_DIR) + path.sep)) return;
  try {
    fs.unlinkSync(resolved);
  } catch {
    /* ignore missing file */
  }
}

function avatarUploadMiddleware(req, res, next) {
  upload.single('avatar')(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(generateError('BadRequest', 'File too large. Maximum size is 2 MB'));
      }
      if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
        return next(generateError('BadRequest', 'Only one image file is allowed'));
      }
      return next(err);
    }
    if (!req.file) {
      return next(generateError('BadRequest', 'Image file is required'));
    }
    const realMime = detectImageMime(req.file.buffer);
    if (!realMime || !ALLOWED_MIME.has(realMime)) {
      return next(generateError('BadRequest', 'Invalid image content'));
    }
    req.avatarMime = realMime;
    next();
  });
}

module.exports = {
  avatarUploadMiddleware,
  saveAvatar,
  deleteManagedAvatar,
  AVATAR_DIR,
  AVATAR_URL_PREFIX,
  MAX_FILE_SIZE,
};