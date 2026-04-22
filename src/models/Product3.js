const mongoose = require('mongoose');

const product3Schema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'name is required'],
      trim: true,
    },

    category: {
      type: String,
      enum: {
        values: ['electronics', 'clothing', 'food', 'general'],
        message: 'category must be one of: electronics, clothing, food, general',
      },
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Product3', product3Schema);
