// ...existing login and logout routes above, unchanged...

router.post('/auth/reset/request', async (req, res) => {
  const result = await passwordReset.requestReset(String(req.body.email || ''));
  if (!result.sent) return res.status(404).json({ error: 'unknown_email' });
  res.status(202).json({ status: 'sent' });
});

router.post('/auth/reset/confirm', async (req, res) => {
  const { token, password } = req.body;
  if (!password || password.length < 10) {
    return res.status(400).json({ error: 'weak_password' });
  }
  const result = await passwordReset.confirmReset(String(token || ''), password);
  if (!result.ok) return res.status(400).json({ error: 'invalid_or_expired' });
  res.status(204).end();
});
