const mongoose = require('mongoose');

const deckListSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  image: {
    type: String
  },
  description: {
    type: String
  },
  stats: {
    matches: {
      type: Number,
      default: 0
    },
    wins: {
      type: Number,
      default: 0
    },
    overallWR: {
      type: String,
      default: '0%'
    },
    wrGoing1st: {
      type: String,
      default: '0%'
    },
    wrGoing2nd: {
      type: String,
      default: '0%'
    }
  }
}, {
  timestamps: true
});

// Update stats before saving
deckListSchema.pre('save', function(next) {
  if (this.isModified('stats')) {
    // Ensure stats are properly formatted
    if (typeof this.stats.overallWR === 'number') {
      this.stats.overallWR = `${this.stats.overallWR}%`;
    }
    if (typeof this.stats.wrGoing1st === 'number') {
      this.stats.wrGoing1st = `${this.stats.wrGoing1st}%`;
    }
    if (typeof this.stats.wrGoing2nd === 'number') {
      this.stats.wrGoing2nd = `${this.stats.wrGoing2nd}%`;
    }
  }
  next();
});

module.exports = mongoose.model('DeckList', deckListSchema);
