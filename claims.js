const router = require('express').Router();
const Item = require('../models/Item');
const Claim = require('../models/Claim');
const { auth, admin } = require('../middleware/auth');
const wrap = require('../middleware/wrap');
const { isId, str } = require('../utils');

// Submit a claim
router.post('/', auth, wrap(async (req, res) => {
  const message = str(req.body.message);
  if (!isId(req.body.itemId)) return res.status(400).json({ message: 'A valid itemId is required' });
  if (message.length < 10 || message.length > 500) return res.status(400).json({ message: 'Explain why this is yours in 10-500 characters' });
  const item = await Item.findById(req.body.itemId);
  if (!item) return res.status(404).json({ message: 'Item not found' });
  if (item.status !== 'open') return res.status(400).json({ message: 'This item is no longer open for claims' });
  if (item.reportedBy.equals(req.user._id)) return res.status(400).json({ message: 'You cannot claim your own listing' });
  if (await Claim.findOne({ item: item._id, claimant: req.user._id, status: { $in: ['pending', 'approved'] } }))
    return res.status(409).json({ message: 'You already have an active claim on this item' });
  const claim = await Claim.create({ item: item._id, claimant: req.user._id, message });
  res.status(201).json(claim);
}));

// Claims I submitted
router.get('/mine', auth, wrap(async (req, res) => {
  res.json(await Claim.find({ claimant: req.user._id }).sort({ createdAt: -1 }).populate('item', 'title type status'));
}));

// Claims others submitted on my listings
router.get('/received', auth, wrap(async (req, res) => {
  const ids = (await Item.find({ reportedBy: req.user._id }).select('_id')).map((i) => i._id);
  res.json(await Claim.find({ item: { $in: ids } }).sort({ createdAt: -1 })
    .populate('item', 'title type status').populate('claimant', 'name email'));
}));

// All claims (admin)
router.get('/', auth, admin, wrap(async (req, res) => {
  res.json(await Claim.find().sort({ createdAt: -1 }).populate('item', 'title type status').populate('claimant', 'name email'));
}));

// Approve or reject (listing owner or admin)
router.patch('/:id', auth, wrap(async (req, res) => {
  if (!isId(req.params.id)) return res.status(400).json({ message: 'Invalid claim id' });
  if (!['approved', 'rejected'].includes(req.body.status)) return res.status(400).json({ message: 'Status must be approved or rejected' });
  const claim = await Claim.findById(req.params.id);
  if (!claim) return res.status(404).json({ message: 'Claim not found' });
  const item = await Item.findById(claim.item);
  if (!item) return res.status(404).json({ message: 'Item no longer exists' });
  if (req.user.role !== 'admin' && !item.reportedBy.equals(req.user._id))
    return res.status(403).json({ message: 'Only the listing owner or an admin can review claims' });
  if (claim.status !== 'pending') return res.status(400).json({ message: 'This claim has already been reviewed' });
  claim.status = req.body.status;
  claim.reviewedBy = req.user._id;
  await claim.save();
  if (claim.status === 'approved') {
    item.status = 'claimed';
    await item.save();
    await Claim.updateMany({ item: item._id, status: 'pending', _id: { $ne: claim._id } }, { status: 'rejected', reviewedBy: req.user._id });
  }
  res.json(claim);
}));

module.exports = router;
