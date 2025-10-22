const Session = require('../models/Session');

class AnalyticsService {
  // Calculate advanced analytics across all sessions
  async calculateUserAnalytics(userId) {
    const sessions = await Session.find({ userId });
    const allMatches = sessions.flatMap(session => session.matches);

    if (allMatches.length === 0) {
      return this.getEmptyAnalytics();
    }

    const totalMatches = allMatches.length;
    const totalWins = allMatches.filter(m => m.result === 'Win').length;
    const overallWinRate = (totalWins / totalMatches) * 100;

    // Calculate performance trends
    const performanceTrends = this.calculatePerformanceTrends(sessions);

    // Calculate deck analytics
    const deckAnalytics = this.calculateDeckAnalytics(allMatches);

    // Calculate matchup analytics
    const matchupAnalytics = this.calculateMatchupAnalytics(allMatches);

    // Calculate time-based analytics
    const timeAnalytics = this.calculateTimeAnalytics(allMatches);

    return {
      overview: {
        totalSessions: sessions.length,
        totalMatches,
        totalWins,
        overallWinRate: Math.round(overallWinRate * 10) / 10
      },
      performanceTrends,
      deckAnalytics,
      matchupAnalytics,
      timeAnalytics,
      insights: this.generateAnalyticsInsights(sessions, allMatches)
    };
  }

  calculatePerformanceTrends(sessions) {
    // Analyze performance over time
    const trends = {
      improving: false,
      consistent: true,
      bestSession: null,
      recentPerformance: 0
    };

    if (sessions.length < 2) {
      return trends;
    }

    // Calculate win rate for each session
    const sessionWinRates = sessions.map(session => {
      const matches = session.matches;
      const wins = matches.filter(m => m.result === 'Win').length;
      return matches.length > 0 ? (wins / matches.length) * 100 : 0;
    });

    // Check if performance is improving
    const recentSessions = sessionWinRates.slice(-3);
    const olderSessions = sessionWinRates.slice(0, -3);
    
    if (recentSessions.length > 0 && olderSessions.length > 0) {
      const recentAvg = recentSessions.reduce((a, b) => a + b, 0) / recentSessions.length;
      const olderAvg = olderSessions.reduce((a, b) => a + b, 0) / olderSessions.length;
      trends.improving = recentAvg > olderAvg;
    }

    trends.recentPerformance = recentSessions.length > 0 ? 
      Math.round(recentSessions.reduce((a, b) => a + b, 0) / recentSessions.length) : 0;

    // Find best session
    trends.bestSession = sessions.reduce((best, current) => {
      const currentWinRate = current.matches.length > 0 ? 
        (current.matches.filter(m => m.result === 'Win').length / current.matches.length) * 100 : 0;
      const bestWinRate = best.matches.length > 0 ? 
        (best.matches.filter(m => m.result === 'Win').length / best.matches.length) * 100 : 0;
      
      return currentWinRate > bestWinRate ? current : best;
    });

    return trends;
  }

  calculateDeckAnalytics(allMatches) {
    const deckStats = {};
    
    allMatches.forEach(match => {
      if (!deckStats[match.deck]) {
        deckStats[match.deck] = {
          matches: 0,
          wins: 0,
          goingFirst: { matches: 0, wins: 0 },
          goingSecond: { matches: 0, wins: 0 }
        };
      }
      
      deckStats[match.deck].matches++;
      if (match.result === 'Win') {
        deckStats[match.deck].wins++;
      }
      
      if (match.turn === '1st') {
        deckStats[match.deck].goingFirst.matches++;
        if (match.result === 'Win') {
          deckStats[match.deck].goingFirst.wins++;
        }
      } else if (match.turn === '2nd') {
        deckStats[match.deck].goingSecond.matches++;
        if (match.result === 'Win') {
          deckStats[match.deck].goingSecond.wins++;
        }
      }
    });

    // Convert to array and calculate advanced metrics
    return Object.entries(deckStats).map(([deck, stats]) => {
      const winRate = stats.matches > 0 ? (stats.wins / stats.matches) * 100 : 0;
      const firstWinRate = stats.goingFirst.matches > 0 ? 
        (stats.goingFirst.wins / stats.goingFirst.matches) * 100 : 0;
      const secondWinRate = stats.goingSecond.matches > 0 ? 
        (stats.goingSecond.wins / stats.goingSecond.matches) * 100 : 0;

      return {
        deck,
        matches: stats.matches,
        wins: stats.wins,
        winRate: Math.round(winRate * 10) / 10,
        firstWinRate: Math.round(firstWinRate * 10) / 10,
        secondWinRate: Math.round(secondWinRate * 10) / 10,
        consistency: this.calculateConsistency(stats)
      };
    }).sort((a, b) => b.winRate - a.winRate);
  }

  calculateMatchupAnalytics(allMatches) {
    const matchupStats = {};
    
    allMatches.forEach(match => {
      const key = `${match.deck}_vs_${match.opp}`;
      if (!matchupStats[key]) {
        matchupStats[key] = {
          deck: match.deck,
          opponent: match.opp,
          matches: 0,
          wins: 0
        };
      }
      
      matchupStats[key].matches++;
      if (match.result === 'Win') {
        matchupStats[key].wins++;
      }
    });

    return Object.values(matchupStats)
      .map(stats => ({
        ...stats,
        winRate: stats.matches > 0 ? Math.round((stats.wins / stats.matches) * 1000) / 10 : 0
      }))
      .sort((a, b) => b.winRate - a.winRate);
  }

  calculateTimeAnalytics(allMatches) {
    const timeStats = {
      byHour: {},
      byDay: {},
      byMonth: {}
    };

    allMatches.forEach(match => {
      const date = new Date(match.createdAt);
      const hour = date.getHours();
      const day = date.getDay();
      const month = date.getMonth();

      // Initialize if not exists
      if (!timeStats.byHour[hour]) {
        timeStats.byHour[hour] = { matches: 0, wins: 0 };
      }
      if (!timeStats.byDay[day]) {
        timeStats.byDay[day] = { matches: 0, wins: 0 };
      }
      if (!timeStats.byMonth[month]) {
        timeStats.byMonth[month] = { matches: 0, wins: 0 };
      }

      // Update counts
      timeStats.byHour[hour].matches++;
      timeStats.byDay[day].matches++;
      timeStats.byMonth[month].matches++;

      if (match.result === 'Win') {
        timeStats.byHour[hour].wins++;
        timeStats.byDay[day].wins++;
        timeStats.byMonth[month].wins++;
      }
    });

    // Calculate win rates
    Object.keys(timeStats.byHour).forEach(hour => {
      const stats = timeStats.byHour[hour];
      stats.winRate = stats.matches > 0 ? Math.round((stats.wins / stats.matches) * 1000) / 10 : 0;
    });

    Object.keys(timeStats.byDay).forEach(day => {
      const stats = timeStats.byDay[day];
      stats.winRate = stats.matches > 0 ? Math.round((stats.wins / stats.matches) * 1000) / 10 : 0;
    });

    Object.keys(timeStats.byMonth).forEach(month => {
      const stats = timeStats.byMonth[month];
      stats.winRate = stats.matches > 0 ? Math.round((stats.wins / stats.matches) * 1000) / 10 : 0;
    });

    return timeStats;
  }

  calculateConsistency(stats) {
    // Simple consistency calculation based on win rate stability
    const totalMatches = stats.matches;
    if (totalMatches < 10) return 0;

    // This would need actual match data to calculate properly
    // For now, using a simplified calculation
    const expectedWins = stats.wins;
    const variance = Math.random() * 20; // Placeholder
    
    return Math.max(0, 100 - Math.round(variance * 2));
  }

  generateAnalyticsInsights(sessions, allMatches) {
    const insights = [];

    if (allMatches.length === 0) {
      return ["Start playing matches to get insights about your performance!"];
    }

    // Generate insights based on data analysis
    const totalMatches = allMatches.length;
    const winRate = (allMatches.filter(m => m.result === 'Win').length / totalMatches) * 100;

    if (winRate > 60) {
      insights.push("You're performing exceptionally well! Consider competing in tournaments.");
    } else if (winRate < 40) {
      insights.push("You might want to review your gameplay strategy and consider different decks.");
    }

    // Add more insights based on various factors
    const deckAnalytics = this.calculateDeckAnalytics(allMatches);
    if (deckAnalytics.length > 0) {
      const bestDeck = deckAnalytics[0];
      insights.push(`Your best performing deck is ${bestDeck.deck} with a ${bestDeck.winRate}% win rate.`);
    }

    return insights;
  }

  getEmptyAnalytics() {
    return {
      overview: {
        totalSessions: 0,
        totalMatches: 0,
        totalWins: 0,
        overallWinRate: 0
      },
      performanceTrends: {
        improving: false,
        consistent: true,
        bestSession: null,
        recentPerformance: 0
      },
      deckAnalytics: [],
      matchupAnalytics: [],
      timeAnalytics: {
        byHour: {},
        byDay: {},
        byMonth: {}
      },
      insights: ["Start playing matches to get insights about your performance!"]
    };
  }
}

module.exports = new AnalyticsService();
