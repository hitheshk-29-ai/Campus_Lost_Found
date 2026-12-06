const router = require('express').Router();
const fs = require('fs');
const path = require('path');
const Item = require('../models/Item');
const Claim = require('../models/Claim');
const { CATEGORIES } = Item;
const { auth } = require('../middleware/auth');
const upload = require('../middleware/upload');
const wrap = require('../middleware/wrap');
const { isId, escapeRegex, str } = require('../utils');

function validate(b) {
  const e = [];
  const t = str(b.title), d = str(b.description), l = str(b.location);
  if (t.length < 3 || t.length > 100) e.push('Item name must be 3-100 characters');
  if (!CATEGORIES.includes(b.category)) e.push('Choose a valid category');
  if (d.length < 10 || d.length > 1000) e.push('Description must be 10-1000 characters');
  if (l.length < 2 || l.length > 100) e.push('Location must be 2-100 characters');
  if (!['lost', 'found'].includes(b.type)) e.push('Type must be lost or found');
  const dt = new Date(b.dateOccurred);
  if (isNaN(dt) || dt > new Date(Date.now() + 864e5)) e.push('Enter a valid date that is not in the future');
  return e;
}
const canEdit = (item, user) => user.role === 'admin' || item.reportedBy.equals(user._id);
const removeImage = (item) => {
  if (item.imageUrl) fs.unlink(path.join(__dirname, '..', item.imageUrl), () => {});
};

// GET /api/items  -- search, filter, sort, paginate (public)
router.get('/', wrap(async (req, res) => {
  const q = req.query, f = {};
  if (['lost', 'found'].includes(q.type)) f.type = q.type;
  if (['open', 'claimed', 'resolved'].includes(q.status)) f.status = q.status;
  if (CATEGORIES.includes(q.category)) f.category = q.category;
  if (typeof q.location === 'string' && q.location.trim()) f.location = new RegExp(escapeRegex(q.location.trim()), 'i');
  if (typeof q.q === 'string' && q.q.trim()) {
    const rx = new RegExp(escapeRegex(q.q.trim()), 'i');
    f.$or = [{ title: rx }, { description: rx }];
  }
  const sorts = { newest: { createdAt: -1 }, oldest: { createdAt: 1 }, date_new: { dateOccurred: -1 }, date_old: { dateOccurred: 1 } };
  const sort = sorts[q.sort] || sorts.newest;
  const limit = Math.min(Math.max(parseInt(q.limit) || 12, 1), 100);
  const page = Math.max(parseInt(q.page) || 1, 1);
  const [items, total] = await Promise.all([
    Item.find(f).sort(sort).skip((page - 1) * limit).limit(limit).populate('reportedBy', 'name'),
    Item.countDocuments(f),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
}));

// CUSTOM FEATURE: duplicate-item alert
// GET /api/items/duplicates?title=&category=
router.get('/duplicates', wrap(async (req, res) => {
  const words = str(req.query.title).toLowerCase().split(/\W+/).filter((w) => w.length >= 3).slice(0, 5);
  if (!words.length) return res.json({ items: [] });
  const f = { status: 'open', title: new RegExp(words.map(escapeRegex).join('|'), 'i') };
  if (CATEGORIES.includes(req.query.category)) f.category = req.query.category;
  const items = await Item.find(f).sort({ createdAt: -1 }).limit(5).select('title type location dateOccurred category');
  res.json({ items });
}));

router.get('/mine', auth, wrap(async (req, res) => {
  res.json(await Item.find({ reportedBy: req.user._id }).sort({ createdAt: -1 }));
}));

router.get('/:id', wrap(async (req, res) => {
  if (!isId(req.params.id)) return res.status(400).json({ message: 'Invalid item id' });
  const item = await Item.findById(req.params.id).populate('reportedBy', 'name');
  if (!item) return res.status(404).json({ message: 'Item not found' });
  res.json(item);
}));

router.post('/', auth, upload.single('image'), wrap(async (req, res) => {
  const b = req.body;
  const errors = validate(b);
  if (errors.length) {
    if (req.file) fs.unlink(req.file.path, () => {});
    return res.status(400).json({ message: errors[0], errors });
  }
  const item = await Item.create({
    title: str(b.title), category: b.category, description: str(b.description), location: str(b.location),
    dateOccurred: new Date(b.dateOccurred), type: b.type,
    imageUrl: req.file ? '/uploads/' + req.file.filename : undefined, reportedBy: req.user._id,
  });
  res.status(201).json(item);
}));

router.put('/:id', auth, wrap(async (req, res) => {
  if (!isId(req.params.id)) return res.status(400).json({ message: 'Invalid item id' });
  const item = await Item.findById(req.params.id);
  if (!item) return res.status(404).json({ message: 'Item not found' });
  if (!canEdit(item, req.user)) return res.status(403).json({ message: 'You can only edit your own listings' });
  const b = req.body;
  const merged = {
    title: b.title ?? item.title, category: b.category ?? item.category, description: b.description ?? item.description,
    location: b.location ?? item.location, type: b.type ?? item.type, dateOccurred: b.dateOccurred ?? item.dateOccurred,
  };
  const errors = validate(merged);
  if (errors.length) return res.status(400).json({ message: errors[0], errors });
  if (b.status !== undefined) {
    const allowed = req.user.role === 'admin' ? ['open', 'claimed', 'resolved'] : ['open', 'resolved'];
    if (!allowed.includes(b.status)) return res.status(400).json({ message: 'Invalid status' });
    item.status = b.status;
  }
  Object.assign(item, { ...merged, title: str(merged.title), description: str(merged.description), location: str(merged.location) });
  await item.save();
  res.json(item);
}));

router.delete('/:id', auth, wrap(async (req, res) => {
  if (!isId(req.params.id)) return res.status(400).json({ message: 'Invalid item id' });
  const item = await Item.findById(req.params.id);
  if (!item) return res.status(404).json({ message: 'Item not found' });
  if (!canEdit(item, req.user)) return res.status(403).json({ message: 'You can only delete your own listings' });
  removeImage(item);
  await Claim.deleteMany({ item: item._id });
  await item.deleteOne();
  res.json({ message: 'Item deleted' });
}));

module.exports = router;
