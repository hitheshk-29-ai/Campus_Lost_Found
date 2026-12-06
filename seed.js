// Usage: npm run seed   (WARNING: clears users, items and claims)
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Item = require('../models/Item');
const Claim = require('../models/Claim');

const daysAgo = (n) => new Date(Date.now() - n * 864e5);

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([User.deleteMany({}), Item.deleteMany({}), Claim.deleteMany({})]);
  const hash = (p) => bcrypt.hash(p, 10);
  const [admin, s1, s2] = await User.create([
    { name: 'Portal Admin', email: 'admin@sai.edu', passwordHash: await hash('Admin@123'), role: 'admin' },
    { name: 'Aarav Kumar', email: 'student1@sai.edu', passwordHash: await hash('Student@123') },
    { name: 'Meera Nair', email: 'student2@sai.edu', passwordHash: await hash('Student@123') },
  ]);
  const rows = [
    ['Black Dell laptop bag', 'Bags', 'Black backpack with a Dell sticker and a blue water bottle inside.', 'Library, Ground Floor', 'lost', 1, s1],
    ['Samsung Galaxy earbuds case', 'Electronics', 'White earbuds case with a small scratch near the hinge.', 'Cafeteria', 'found', 2, s2],
    ['Student ID card - B.Tech CSE', 'ID & Cards', 'Sai University ID card in a transparent holder, name begins with R.', 'Main Gate', 'found', 2, s2],
    ['Bike key with red keychain', 'Keys', 'Two keys on a red keychain with a small football charm.', 'Parking Lot B', 'lost', 3, s1],
    ['Data Structures textbook', 'Books & Notes', 'Thick blue textbook with handwritten notes on the first pages.', 'Block A, Room 204', 'lost', 4, s2],
    ['Grey hoodie', 'Clothing', 'Grey zip hoodie, size M, left on a bench after evening practice.', 'Sports Ground', 'found', 5, s1],
    ['Casio calculator fx-991', 'Electronics', 'Scientific calculator with initials "KS" written on the back.', 'Exam Hall 2', 'found', 6, s2],
    ['Silver wrist watch', 'Accessories', 'Analog silver watch with a brown leather strap.', 'Gym', 'lost', 7, s1],
    ['Water bottle (green steel)', 'Other', 'Green steel bottle with a dent near the bottom.', 'Block B, Corridor', 'found', 8, s2],
    ['Prescription glasses', 'Accessories', 'Black rectangular frame in a soft blue case.', 'Auditorium', 'lost', 9, s1],
    ['Cricket bat (Kashmir willow)', 'Sports', 'Bat with blue grip tape and the name "Dev" on the handle.', 'Sports Ground', 'found', 10, s2],
    ['USB pen drive 64GB', 'Electronics', 'Red SanDisk pen drive with a black lanyard.', 'Computer Lab 3', 'lost', 11, s1],
  ];
  const items = await Item.create(rows.map(([title, category, description, location, type, d, by]) => ({
    title, category, description, location, type, dateOccurred: daysAgo(d), reportedBy: by._id,
  })));
  await Claim.create([
    { item: items[1]._id, claimant: s1._id, message: 'These are my earbuds, I can show the matching pair and the receipt.' },
    { item: items[0]._id, claimant: s2._id, message: 'I saw this bag near the library, but I am checking if it is mine.', status: 'rejected', reviewedBy: admin._id },
    { item: items[6]._id, claimant: s1._id, message: 'The calculator has my initials KS on the back; I lost it during the exam.' },
  ]);
  console.log(`Seeded ${items.length} items, 3 users, 3 claims.\nAdmin: admin@sai.edu / Admin@123\nUsers: student1@sai.edu, student2@sai.edu / Student@123`);
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
