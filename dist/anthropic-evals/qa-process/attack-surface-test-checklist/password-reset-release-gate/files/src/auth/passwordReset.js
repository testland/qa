const db = require('../db');
const logger = require('../logger');
const mailer = require('../email/mailer');
const { hashPassword } = require('../crypto');

const RESET_TTL_MS = 24 * 60 * 60 * 1000;

function newToken() {
  return Math.random().toString(36).slice(2, 12);
}

async function requestReset(email) {
  const user = await db.users.findByEmail(email);
  if (!user) return { sent: false };
  const token = newToken();
  await db.passwordResets.insert({
    userId: user.id,
    token,
    expiresAt: new Date(Date.now() + RESET_TTL_MS),
  });
  const resetUrl = `${process.env.APP_URL}/reset?token=${token}`;
  logger.info(`password reset requested for ${email}, link ${resetUrl}`);
  await mailer.send(email, 'reset', { resetUrl });
  return { sent: true };
}

async function confirmReset(token, newPassword) {
  const row = await db.passwordResets.findByToken(token);
  if (!row || row.expiresAt < new Date()) return { ok: false };
  await db.users.updatePassword(row.userId, await hashPassword(newPassword));
  return { ok: true };
}

module.exports = { requestReset, confirmReset };
