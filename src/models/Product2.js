const mongoose = require('mongoose');

const product2Schema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'name is required'],
      trim: true,
    },

    category: {
      type: String,
      minlength: [2, 'category must be at least 2 characters'],
      maxlength: [100, 'category cannot exceed 100 characters'],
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

module.exports = mongoose.model('Product2', product2Schema);
