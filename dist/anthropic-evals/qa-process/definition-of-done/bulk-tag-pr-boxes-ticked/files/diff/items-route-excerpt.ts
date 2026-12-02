// src/routes/items.ts at 9c41e7a
router.get('/v1/items/:id', async (req, res) => {
  const end = metrics.timer('items.get');
  const item = await items.find(req.params.id);
  end();
  res.json(item);
});

router.post('/v1/items/bulk-tag', async (req, res) => {
  const { itemIds, tags } = req.body;
  if (!Array.isArray(itemIds) || itemIds.length > 100) {
    return res.status(422).json({ error: 'batch_limit' });
  }
  const result = await tagService.applyAll(itemIds, tags);
  res.json(result);
});
