const router = require('express').Router();
const User = require('../models/User');
const Item = require('../models/Item');
const Claim = require('../models/Claim');
const { auth, admin } = require('../middleware/auth');
const wrap = require('../middleware/wrap');

router.get('/stats', auth, admin, wrap(async (req, res) => {
  const count = (M, f = {}) => M.countDocuments(f);
  const [users, items, lost, found, open, claimedItems, resolved, pending, approved, rejected, byCategory] = await Promise.all([
    count(User), count(Item), count(Item, { type: 'lost' }), count(Item, { type: 'found' }),
    count(Item, { status: 'open' }), count(Item, { status: 'claimed' }), count(Item, { status: 'resolved' }),
    count(Claim, { status: 'pending' }), count(Claim, { status: 'approved' }), count(Claim, { status: 'rejected' }),
    Item.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
  ]);
  res.json({ users, items, lost, found, open, claimed: claimedItems, resolved,
    claims: { pending, approved, rejected }, byCategory: byCategory.map((c) => ({ category: c._id, count: c.count })) });
}));

module.exports = router;
