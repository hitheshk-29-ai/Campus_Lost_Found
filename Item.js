const mongoose = require('mongoose');
const CATEGORIES = ['Electronics', 'ID & Cards', 'Books & Notes', 'Keys', 'Clothing', 'Bags', 'Accessories', 'Sports', 'Other'];
const itemSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, minlength: 3, maxlength: 100 },
  category: { type: String, required: true, enum: CATEGORIES },
  description: { type: String, required: true, trim: true, minlength: 10, maxlength: 1000 },
  location: { type: String, required: true, trim: true, maxlength: 100 },
  dateOccurred: { type: Date, required: true },
  type: { type: String, required: true, enum: ['lost', 'found'] },
  imageUrl: { type: String },
  status: { type: String, enum: ['open', 'claimed', 'resolved'], default: 'open' },
  reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });
module.exports = mongoose.model('Item', itemSchema);
module.exports.CATEGORIES = CATEGORIES;
