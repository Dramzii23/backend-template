const mongoose = require('mongoose');

const product2Schema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'name is required'],
      minlength: [2, 'name must be at least 2 characters'],
      maxlength: [100, 'name cannot exceed 100 characters'],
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

module.exports = mongoose.model('Product2', product2Schema);
