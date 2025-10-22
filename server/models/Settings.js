const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  theme: {
    type: String,
    enum: ['default', 'dark', 'light'],
    default: 'default'
  },
  pointsFormula: {
    type: String,
    enum: ['rated', 'dc'],
    default: 'rated'
  },
  shareData: {
    type: Boolean,
    default: true
  },
  showDeckLists: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Create default settings when user is created
settingsSchema.statics.createDefault = function(userId) {
  return this.create({
    userId,
    theme: 'default',
    pointsFormula: 'rated',
    shareData: true,
    showDeckLists: true
  });
};

module.exports = mongoose.model('Settings', settingsSchema);
