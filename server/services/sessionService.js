const Session = require('../models/Session');

class SessionService {
  // Recalculate session points
  async recalcSessionPoints(sessionId) {
    const session = await Session.findById(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    let points = session.pointsStart;
    let peak = points;

    session.matches.forEach(match => {
      match.pointsBefore = points;
      
      if (match.customPointsAfter !== undefined) {
        points = match.customPointsAfter;
      } else {
        if (session.formula === 'rated') {
          points = match.result === 'Win' ? points + 7 : points - 7;
        } else {
          if (match.result === 'Win') {
            points += 1;
          } else {
            points -= (points < 15) ? 0.5 : 1;
          }
        }
      }
      
      match.pointsAfter = points;
      peak = Math.max(peak, points);
    });

    session.peakPoints = peak;
    await session.save();
    
    return session;
  }

  // Get session statistics
  async getSessionStats(sessionId) {
    const session = await Session.findById(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    const matches = session.matches;
    const total = matches.length;
    const wins = matches.filter(m => m.result === 'Win').length;
    const winRate = total > 0 ? (wins / total) * 100 : 0;

    // Calculate performance by deck
    const deckPerformance = {};
    session.decks.forEach(deck => {
      const deckMatches = matches.filter(m => m.deck === deck);
      const deckWins = deckMatches.filter(m => m.result === 'Win').length;
      const deckWR = deckMatches.length > 0 ? (deckWins / deckMatches.length) * 100 : 0;
      
      deckPerformance[deck] = {
        matches: deckMatches.length,
        wins: deckWins,
        winRate: Math.round(deckWR * 10) / 10
      };
    });

    return {
      sessionId: session._id,
      overall: {
        totalMatches: total,
        wins: wins,
        winRate: Math.round(winRate * 10) / 10,
        peakPoints: session.peakPoints,
        currentPoints: total ? matches[total - 1].pointsAfter : session.pointsStart
      },
      deckPerformance
    };
  }

  // Calculate session trends
  async calculateSessionTrends(sessionId) {
    const session = await Session.findById(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    const matches = session.matches;
    
    if (matches.length < 10) {
      return { trend: 'insufficient data' };
    }

    const trends = {
      performance: this.calculatePerformanceTrend(matches),
      deckUsage: this.calculateDeckUsageTrend(matches, session.decks),
      matchupTrends: this.calculateMatchupTrends(matches)
    };

    return trends;
  }

  calculatePerformanceTrend(matches) {
    const windowSize = Math.min(10, Math.floor(matches.length / 4));
    const segments = [];
    
    for (let i = 0; i < matches.length; i += windowSize) {
      const segment = matches.slice(i, i + windowSize);
      const wins = segment.filter(m => m.result === 'Win').length;
      segments.push({
        start: i + 1,
        end: i + segment.length,
        winRate: segment.length > 0 ? (wins / segment.length) * 100 : 0
      });
    }

    return segments;
  }

  calculateDeckUsageTrend(matches, decks) {
    const usage = {};
    const totalMatches = matches.length;
    
    decks.forEach(deck => {
      const deckMatches = matches.filter(m => m.deck === deck);
      usage[deck] = {
        total: deckMatches.length,
        percentage: totalMatches > 0 ? (deckMatches.length / totalMatches) * 100 : 0,
        recentUsage: this.calculateRecentUsage(matches, deck)
      };
    });

    return usage;
  }

  calculateRecentUsage(matches, deck) {
    const recentMatches = matches.slice(-20);
    const deckMatches = recentMatches.filter(m => m.deck === deck);
    return recentMatches.length > 0 ? (deckMatches.length / recentMatches.length) * 100 : 0;
  }

  calculateMatchupTrends(matches) {
    const matchups = {};
    const recentMatches = matches.slice(-30);
    
    recentMatches.forEach(match => {
      const key = `${match.deck}_vs_${match.opp}`;
      if (!matchups[key]) {
        matchups[key] = { wins: 0, losses: 0 };
      }
      
      if (match.result === 'Win') {
        matchups[key].wins++;
      } else {
        matchups[key].losses++;
      }
    });

    return Object.entries(matchups)
      .map(([matchup, stats]) => {
        const total = stats.wins + stats.losses;
        return {
          matchup,
          wins: stats.wins,
          losses: stats.losses,
          winRate: total > 0 ? (stats.wins / total) * 100 : 0,
          totalMatches: total
        };
      })
      .filter(m => m.totalMatches >= 3)
      .sort((a, b) => b.winRate - a.winRate);
  }
}

module.exports = new SessionService();
