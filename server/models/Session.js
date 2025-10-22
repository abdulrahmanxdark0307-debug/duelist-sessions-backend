const mongoose = require('mongoose');

const matchSchema = new mongoose.Schema({
  deck: {
    type: String,
    required: true
  },
  opp: {
    type: String,
    required: true
  },
  result: {
    type: String,
    enum: ['Win', 'Loss'],
    required: true
  },
  turn: {
    type: String,
    enum: ['1st', '2nd', '']
  },
  pointsBefore: {
    type: Number,
    required: true
  },
  pointsAfter: {
    type: Number,
    required: true
  },
  customPointsAfter: {
    type: Number
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const sessionSchema = new mongoose.Schema({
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
  createdAt: {
    type: Date,
    default: Date.now
  },
  matches: [matchSchema],
  decks: [{
    type: String
  }],
  pointsStart: {
    type: Number,
    default: 1500
  },
  defaultDeck: {
    type: String
  },
  formula: {
    type: String,
    enum: ['rated', 'dc'],
    default: 'rated'
  },
  peakPoints: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Recalculate points before saving
sessionSchema.pre('save', function(next) {
  if (this.isModified('matches')) {
    this.peakPoints = this.calculatePeakPoints();
  }
  next();
});

sessionSchema.methods.calculatePeakPoints = function() {
  let points = this.pointsStart;
  let peak = points;

  this.matches.forEach(match => {
    points = match.pointsAfter;
    peak = Math.max(peak, points);
  });

  return peak;
};

sessionSchema.methods.addMatch = function(matchData) {
  const lastMatch = this.matches[this.matches.length - 1];
  const lastPoints = lastMatch ? lastMatch.pointsAfter : this.pointsStart;

  const match = {
    ...matchData,
    pointsBefore: lastPoints,
    createdAt: new Date()
  };

  this.matches.push(match);
  return this.save();
};

module.exports = mongoose.model('Session', sessionSchema);
