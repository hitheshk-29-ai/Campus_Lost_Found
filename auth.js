const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { auth } = require('../middleware/auth');
const wrap = require('../middleware/wrap');
const { str } = require('../utils');

const sign = (u) => jwt.sign({ id: u._id }, process.env.JWT_SECRET, { expiresIn: '2d' });
const pub = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role });

router.post('/register', wrap(async (req, res) => {
  const name = str(req.body.name);
  const email = str(req.body.email).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const errors = [];
  if (name.length < 2 || name.length > 60) errors.push('Name must be 2-60 characters');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('A valid email is required');
  if (password.length < 8 || !/\d/.test(password) || !/[A-Za-z]/.test(password))
    errors.push('Password needs at least 8 characters, with letters and a number');
  if (errors.length) return res.status(400).json({ message: errors[0], errors });
  if (await User.findOne({ email })) return res.status(409).json({ message: 'This email is already registered' });
  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 10) }); // role is always "user"
  res.status(201).json({ token: sign(user), user: pub(user) });
}));

router.post('/login', wrap(async (req, res) => {
  const email = str(req.body.email).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const user = email && (await User.findOne({ email }));
  if (!user || !(await bcrypt.compare(password, user.passwordHash)))
    return res.status(401).json({ message: 'Incorrect email or password' });
  res.json({ token: sign(user), user: pub(user) });
}));

router.get('/me', auth, (req, res) => res.json({ user: pub(req.user) }));

module.exports = router;
