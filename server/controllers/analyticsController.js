const Session = require('../models/Session');

class AnalyticsController {
  // Get session analytics
  async getSessionAnalytics(req, res) {
    try {
      const session = await Session.findOne({
        _id: req.params.sessionId,
        userId: req.user._id
      });

      if (!session) {
        return res.status(404).json({
          success: false,
          message: 'Session not found'
        });
      }

      const analytics = this.calculateSessionAnalytics(session);
      
      res.json({
        success: true,
        data: analytics
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to fetch session analytics',
        error: error.message
      });
    }
  }

  // Get global analytics across all sessions
  async getGlobalAnalytics(req, res) {
    try {
      const sessions = await Session.find({ userId: req.user._id });
      const analytics = this.calculateGlobalAnalytics(sessions);
      
      res.json({
        success: true,
        data: analytics
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to fetch global analytics',
        error: error.message
      });
    }
  }

  // Get match predictions
  async getPredictions(req, res) {
    try {
      const { sessionId, yourDeck, oppDeck, turnOrder } = req.body;
      
      const session = await Session.findOne({
        _id: sessionId,
        userId: req.user._id
      });

      if (!session) {
        return res.status(404).json({
          success: false,
          message: 'Session not found'
        });
      }

      const prediction = this.calculatePrediction(session, yourDeck, oppDeck, turnOrder);
      
      res.json({
        success: true,
        data: prediction
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to calculate prediction',
        error: error.message
      });
    }
  }

  calculateSessionAnalytics(session) {
    const matches = session.matches;
    const total = matches.length;
    const wins = matches.filter(m => m.result === 'Win').length;
    const winRate = total > 0 ? (wins / total) * 100 : 0;

    // Calculate deck performance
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

    // Calculate recent performance (last 10 matches)
    const recentMatches = matches.slice(-10);
    const recentWins = recentMatches.filter(m => m.result === 'Win').length;
    const recentWR = recentMatches.length > 0 ? (recentWins / recentMatches.length) * 100 : 0;

    // Calculate performance trends
    const trends = this.calculatePerformanceTrends(matches);

    return {
      sessionId: session._id,
      overall: {
        totalMatches: total,
        wins: wins,
        winRate: Math.round(winRate * 10) / 10,
        peakPoints: session.peakPoints,
        currentPoints: total ? matches[total - 1].pointsAfter : session.pointsStart
      },
      deckPerformance,
      recentPerformance: {
        matches: recentMatches.length,
        wins: recentWins,
        winRate: Math.round(recentWR * 10) / 10
      },
      trends,
      recommendedDecks: this.getRecommendedDecks(session)
    };
  }

  calculateGlobalAnalytics(sessions) {
    const allMatches = sessions.flatMap(session => session.matches);
    const total = allMatches.length;
    const wins = allMatches.filter(m => m.result === 'Win').length;
    const winRate = total > 0 ? (wins / total) * 100 : 0;

    // Calculate performance by time period
    const timePerformance = this.calculateTimePerformance(allMatches);

    // Calculate best performing decks
    const deckPerformance = this.calculateGlobalDeckPerformance(allMatches);

    // Calculate session statistics
    const sessionStats = this.calculateSessionStats(sessions);

    return {
      overall: {
        totalSessions: sessions.length,
        totalMatches: total,
        wins: wins,
        winRate: Math.round(winRate * 10) / 10
      },
      timePerformance,
      deckPerformance,
      sessionStats,
      insights: this.generateGlobalInsights(sessions, allMatches)
    };
  }

  calculatePrediction(session, yourDeck, oppDeck, turnOrder) {
    const matches = session.matches;
    
    const overallMatches = matches.filter(m => m.deck === yourDeck);
    const overallWins = overallMatches.filter(m => m.result === 'Win').length;
    const overallWR = overallMatches.length > 0 ? Math.round(overallWins / overallMatches.length * 100) : 50;
    
    const turnMatches = matches.filter(m => m.deck === yourDeck && m.turn === turnOrder);
    const turnWins = turnMatches.filter(m => m.result === 'Win').length;
    const turnWR = turnMatches.length > 0 ? Math.round(turnWins / turnMatches.length * 100) : 50;
    
    const matchupMatches = matches.filter(m => m.deck === yourDeck && m.opp === oppDeck);
    const matchupWins = matchupMatches.filter(m => m.result === 'Win').length;
    const matchupWR = matchupMatches.length > 0 ? Math.round(matchupWins / matchupMatches.length * 100) : 50;
    
    const recentMatches = matches.filter(m => m.deck === yourDeck).slice(-10);
    const recentWins = recentMatches.filter(m => m.result === 'Win').length;
    const recentWR = recentMatches.length > 0 ? Math.round(recentWins / recentMatches.length * 100) : 50;
    
    const winProbability = Math.round(
      (overallWR * 0.3) + (turnWR * 0.2) + (matchupWR * 0.3) + (recentWR * 0.2)
    );
    
    let confidence = 0;
    if (overallMatches.length >= 5) confidence += 30;
    if (turnMatches.length >= 3) confidence += 20;
    if (matchupMatches.length >= 2) confidence += 30;
    if (recentMatches.length >= 3) confidence += 20;
    
    const insight = this.generateInsight(winProbability, turnOrder, turnWR);
    
    return {
      winProbability,
      confidence,
      factors: {
        overallWR,
        turnWR,
        matchupWR,
        recentWR
      },
      insight
    };
  }

  calculatePerformanceTrends(matches) {
    if (matches.length < 10) {
      return { trend: 'insufficient data', change: 0 };
    }

    const firstHalf = matches.slice(0, Math.floor(matches.length / 2));
    const secondHalf = matches.slice(Math.floor(matches.length / 2));
    
    const firstHalfWins = firstHalf.filter(m => m.result === 'Win').length;
    const secondHalfWins = secondHalf.filter(m => m.result === 'Win').length;
    
    const firstHalfWR = firstHalf.length > 0 ? (firstHalfWins / firstHalf.length) * 100 : 0;
    const secondHalfWR = secondHalf.length > 0 ? (secondHalfWins / secondHalf.length) * 100 : 0;
    
    const change = secondHalfWR - firstHalfWR;
    
    let trend = 'stable';
    if (change > 10) trend = 'improving';
    else if (change < -10) trend = 'declining';
    
    return {
      trend,
      change: Math.round(change * 10) / 10,
      firstHalfWR: Math.round(firstHalfWR * 10) / 10,
      secondHalfWR: Math.round(secondHalfWR * 10) / 10
    };
  }

  calculateTimePerformance(matches) {
    const timeStats = {
      byHour: {},
      byDay: {}
    };

    matches.forEach(match => {
      const date = new Date(match.createdAt);
      const hour = date.getHours();
      const day = date.getDay();

      // Initialize if not exists
      if (!timeStats.byHour[hour]) {
        timeStats.byHour[hour] = { matches: 0, wins: 0 };
      }
      if (!timeStats.byDay[day]) {
        timeStats.byDay[day] = { matches: 0, wins: 0 };
      }

      // Update counts
      timeStats.byHour[hour].matches++;
      timeStats.byDay[day].matches++;

      if (match.result === 'Win') {
        timeStats.byHour[hour].wins++;
        timeStats.byDay[day].wins++;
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

    return timeStats;
  }

  calculateGlobalDeckPerformance(matches) {
    const deckStats = {};
    
    matches.forEach(match => {
      if (!deckStats[match.deck]) {
        deckStats[match.deck] = { matches: 0, wins: 0 };
      }
      deckStats[match.deck].matches++;
      if (match.result === 'Win') {
        deckStats[match.deck].wins++;
      }
    });

    // Convert to array and calculate win rates
    return Object.entries(deckStats)
      .map(([deck, stats]) => ({
        deck,
        matches: stats.matches,
        wins: stats.wins,
        winRate: stats.matches > 0 ? Math.round((stats.wins / stats.matches) * 1000) / 10 : 0
      }))
      .sort((a, b) => b.winRate - a.winRate)
      .slice(0, 10); // Top 10 decks
  }

  calculateSessionStats(sessions) {
    const stats = {
      totalSessions: sessions.length,
      averageMatches: 0,
      mostPlayedSession: null,
      bestPerformingSession: null
    };

    if (sessions.length === 0) return stats;

    let totalMatches = 0;
    let maxMatches = 0;
    let bestWinRate = 0;

    sessions.forEach(session => {
      const matches = session.matches;
      totalMatches += matches.length;

      if (matches.length > maxMatches) {
        maxMatches = matches.length;
        stats.mostPlayedSession = session.name;
      }

      if (matches.length > 0) {
        const wins = matches.filter(m => m.result === 'Win').length;
        const winRate = (wins / matches.length) * 100;
        
        if (winRate > bestWinRate) {
          bestWinRate = winRate;
          stats.bestPerformingSession = session.name;
        }
      }
    });

    stats.averageMatches = Math.round(totalMatches / sessions.length);
    stats.bestWinRate = Math.round(bestWinRate * 10) / 10;

    return stats;
  }

  getRecommendedDecks(session) {
    const matches = session.matches;
    const decks = session.decks || [];
    
    const oppDecks = {};
    matches.forEach(m => {
      oppDecks[m.opp] = (oppDecks[m.opp] || 0) + 1;
    });
    
    const deckScores = decks.map(deck => {
      let score = 0;
      let confidence = 0;
      
      Object.keys(oppDecks).forEach(oppDeck => {
        const matchupMatches = matches.filter(m => m.deck === deck && m.opp === oppDeck);
        if (matchupMatches.length > 0) {
          const wins = matchupMatches.filter(m => m.result === 'Win').length;
          const wr = wins / matchupMatches.length;
          score += wr * oppDecks[oppDeck];
          confidence += matchupMatches.length;
        }
      });
      
      const deckMatches = matches.filter(m => m.deck === deck);
      const deckWins = deckMatches.filter(m => m.result === 'Win').length;
      const overallWR = deckMatches.length > 0 ? (deckWins / deckMatches.length) * 100 : 50;
      
      const metaScore = Math.round(score * 10 + overallWR);
      const predWR = Math.min(85, Math.max(15, Math.round(overallWR)));
      
      return {
        deck,
        predWR,
        confidence: Math.min(100, Math.round(confidence * 5)),
        metaScore
      };
    });
    
    return deckScores.sort((a, b) => b.metaScore - a.metaScore).slice(0, 5);
  }

  generateInsight(winProbability, turnOrder, turnWR) {
    let insight = "Based on your historical performance, ";
    
    if (winProbability >= 70) {
      insight += "you have a strong advantage in this matchup. Consider playing aggressively.";
    } else if (winProbability >= 55) {
      insight += "you have a slight advantage. Focus on your game plan and avoid risky plays.";
    } else if (winProbability >= 45) {
      insight += "this is a fairly even matchup. The outcome will likely depend on skill and luck.";
    } else {
      insight += "you're at a disadvantage. Consider a different deck or focus on countering their strategy.";
    }
    
    if (turnOrder === '1st' && turnWR > 55) {
      insight += " Your performance going first is particularly strong.";
    } else if (turnOrder === '2nd' && turnWR > 55) {
      insight += " Your performance going second is particularly strong.";
    }
    
    return insight;
  }

  generateGlobalInsights(sessions, allMatches) {
    const insights = [];
    
    if (allMatches.length === 0) {
      return ["Start playing matches to get insights about your performance!"];
    }

    // Generate insights based on global data analysis
    const totalMatches = allMatches.length;
    const winRate = (allMatches.filter(m => m.result === 'Win').length / totalMatches) * 100;

    if (winRate > 60) {
      insights.push("You're performing exceptionally well! Consider competing in tournaments.");
    } else if (winRate < 40) {
      insights.push("You might want to review your gameplay strategy and consider different decks.");
    }

    // Add more insights based on various factors
    const deckPerformance = this.calculateGlobalDeckPerformance(allMatches);
    if (deckPerformance.length > 0) {
      const bestDeck = deckPerformance[0];
      insights.push(`Your best performing deck is ${bestDeck.deck} with a ${bestDeck.winRate}% win rate.`);
    }

    const timePerformance = this.calculateTimePerformance(allMatches);
    const bestTime = this.findBestPerformanceTime(timePerformance.byHour);
    if (bestTime) {
      insights.push(`You perform best during ${bestTime.hour}:00 with a ${bestTime.winRate}% win rate.`);
    }

    return insights;
  }

  findBestPerformanceTime(timeStats) {
    let bestTime = null;
    let bestWinRate = 0;

    Object.entries(timeStats).forEach(([hour, stats]) => {
      if (stats.matches >= 5 && stats.winRate > bestWinRate) {
        bestWinRate = stats.winRate;
        bestTime = { hour: parseInt(hour), winRate: stats.winRate };
      }
    });

    return bestTime;
  }
}

module.exports = new AnalyticsController();