const fs = require('fs/promises');
const path = require('path');

// served statically by express.static('public')
const AVATAR_DIR = path.join(__dirname, '../../public/uploads/avatars');

async function save(userId, file) {
  const ext = path.extname(file.originalname).toLowerCase();
  const name = `${userId}-${Date.now()}${ext}`;
  await fs.mkdir(AVATAR_DIR, { recursive: true });
  await fs.writeFile(path.join(AVATAR_DIR, name), file.buffer);
  return `/uploads/avatars/${name}`;
}

async function remove(userId) {
  const files = await fs.readdir(AVATAR_DIR);
  const mine = files.filter((f) => f.startsWith(`${userId}-`));
  await Promise.all(mine.map((f) => fs.unlink(path.join(AVATAR_DIR, f))));
}

module.exports = { save, remove };
