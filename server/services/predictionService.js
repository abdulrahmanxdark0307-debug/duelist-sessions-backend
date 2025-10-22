const Session = require('../models/Session');

class PredictionService {
  // Enhanced prediction with machine learning-like features
  async calculateEnhancedPrediction(sessionId, yourDeck, oppDeck, turnOrder) {
    const session = await Session.findById(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    const matches = session.matches;
    
    // Base factors
    const basePrediction = this.calculateBasePrediction(matches, yourDeck, oppDeck, turnOrder);
    
    // Advanced factors
    const advancedFactors = this.calculateAdvancedFactors(matches, yourDeck, oppDeck, turnOrder);
    
    // Meta factors
    const metaFactors = this.calculateMetaFactors(session, yourDeck, oppDeck);
    
    // Combine all factors
    const enhancedPrediction = this.combineFactors(basePrediction, advancedFactors, metaFactors);
    
    return enhancedPrediction;
  }

  calculateBasePrediction(matches, yourDeck, oppDeck, turnOrder) {
    const overallMatches = matches.filter(m => m.deck === yourDeck);
    const overallWins = overallMatches.filter(m => m.result === 'Win').length;
    const overallWR = overallMatches.length > 0 ? (overallWins / overallMatches.length) * 100 : 50;
    
    const turnMatches = matches.filter(m => m.deck === yourDeck && m.turn === turnOrder);
    const turnWins = turnMatches.filter(m => m.result === 'Win').length;
    const turnWR = turnMatches.length > 0 ? (turnWins / turnMatches.length) * 100 : 50;
    
    const matchupMatches = matches.filter(m => m.deck === yourDeck && m.opp === oppDeck);
    const matchupWins = matchupMatches.filter(m => m.result === 'Win').length;
    const matchupWR = matchupMatches.length > 0 ? (matchupWins / matchupMatches.length) * 100 : 50;
    
    const recentMatches = matches.filter(m => m.deck === yourDeck).slice(-10);
    const recentWins = recentMatches.filter(m => m.result === 'Win').length;
    const recentWR = recentMatches.length > 0 ? (recentWins / recentMatches.length) * 100 : 50;

    return {
      overallWR,
      turnWR,
      matchupWR,
      recentWR
    };
  }

  calculateAdvancedFactors(matches, yourDeck, oppDeck, turnOrder) {
    // Streak analysis
    const streakFactor = this.calculateStreakFactor(matches, yourDeck);
    
    // Performance trend
    const trendFactor = this.calculateTrendFactor(matches, yourDeck);
    
    // Deck familiarity
    const familiarityFactor = this.calculateFamiliarityFactor(matches, yourDeck);
    
    // Opponent deck frequency
    const frequencyFactor = this.calculateFrequencyFactor(matches, oppDeck);

    return {
      streakFactor,
      trendFactor,
      familiarityFactor,
      frequencyFactor
    };
  }

  calculateMetaFactors(session, yourDeck, oppDeck) {
    // Session context
    const sessionContext = this.analyzeSessionContext(session);
    
    // Deck synergy (placeholder - would need more complex analysis)
    const synergyFactor = this.estimateDeckSynergy(yourDeck, oppDeck);
    
    return {
      sessionContext,
      synergyFactor
    };
  }

  calculateStreakFactor(matches, yourDeck) {
    const deckMatches = matches.filter(m => m.deck === yourDeck);
    if (deckMatches.length < 3) return 0;

    const recentMatches = deckMatches.slice(-5);
    const wins = recentMatches.filter(m => m.result === 'Win').length;
    const winRate = wins / recentMatches.length;

    // Positive streak boosts confidence
    if (winRate >= 0.8) return 10;
    if (winRate >= 0.6) return 5;
    if (winRate <= 0.2) return -5;
    if (winRate <= 0.4) return -2;
    
    return 0;
  }

  calculateTrendFactor(matches, yourDeck) {
    const deckMatches = matches.filter(m => m.deck === yourDeck);
    if (deckMatches.length < 6) return 0;

    const firstHalf = deckMatches.slice(0, Math.floor(deckMatches.length / 2));
    const secondHalf = deckMatches.slice(Math.floor(deckMatches.length / 2));
    
    const firstWinRate = firstHalf.length > 0 ? 
      firstHalf.filter(m => m.result === 'Win').length / firstHalf.length : 0;
    const secondWinRate = secondHalf.length > 0 ? 
      secondHalf.filter(m => m.result === 'Win').length / secondHalf.length : 0;

    // Improving performance
    if (secondWinRate > firstWinRate + 0.2) return 8;
    if (secondWinRate > firstWinRate + 0.1) return 4;
    
    // Declining performance
    if (secondWinRate < firstWinRate - 0.2) return -8;
    if (secondWinRate < firstWinRate - 0.1) return -4;
    
    return 0;
  }

  calculateFamiliarityFactor(matches, yourDeck) {
    const deckMatches = matches.filter(m => m.deck === yourDeck);
    const totalMatches = matches.length;
    
    if (totalMatches === 0) return 0;

    const deckUsageRate = deckMatches.length / totalMatches;
    
    // More familiarity with deck increases confidence
    if (deckUsageRate > 0.5) return 5;
    if (deckUsageRate > 0.3) return 3;
    if (deckUsageRate > 0.1) return 1;
    
    return 0;
  }

  calculateFrequencyFactor(matches, oppDeck) {
    const oppMatches = matches.filter(m => m.opp === oppDeck);
    const totalMatches = matches.length;
    
    if (totalMatches === 0) return 0;

    const oppFrequency = oppMatches.length / totalMatches;
    
    // More experience against opponent deck increases confidence
    if (oppFrequency > 0.3) return 5;
    if (oppFrequency > 0.15) return 3;
    if (oppFrequency > 0.05) return 1;
    
    return 0;
  }

  analyzeSessionContext(session) {
    const matches = session.matches;
    if (matches.length === 0) return 0;

    const recentMatches = matches.slice(-10);
    const recentWins = recentMatches.filter(m => m.result === 'Win').length;
    const recentWinRate = recentWins / recentMatches.length;

    // Good recent performance in session boosts confidence
    if (recentWinRate > 0.7) return 5;
    if (recentWinRate > 0.5) return 2;
    if (recentWinRate < 0.3) return -3;
    
    return 0;
  }

  estimateDeckSynergy(yourDeck, oppDeck) {
    // This is a simplified placeholder
    // In a real implementation, this would analyze deck archetypes and matchups
    const synergyMap = {
      'Branded_vs_Mitsu': 5,
      'Mitsu_vs_Branded': -2,
      'Orcust_vs_Maliss': 3,
      'Maliss_vs_Orcust': -1
    };

    const key = `${yourDeck}_vs_${oppDeck}`;
    return synergyMap[key] || 0;
  }

  combineFactors(basePrediction, advancedFactors, metaFactors) {
    // Weighted combination of all factors
    const baseWinProbability = (
      basePrediction.overallWR * 0.3 +
      basePrediction.turnWR * 0.2 +
      basePrediction.matchupWR * 0.3 +
      basePrediction.recentWR * 0.2
    );

    // Apply advanced factors
    let adjustedProbability = baseWinProbability;
    adjustedProbability += advancedFactors.streakFactor;
    adjustedProbability += advancedFactors.trendFactor;
    adjustedProbability += advancedFactors.familiarityFactor;
    adjustedProbability += advancedFactors.frequencyFactor;

    // Apply meta factors
    adjustedProbability += metaFactors.sessionContext;
    adjustedProbability += metaFactors.synergyFactor;

    // Ensure probability stays within reasonable bounds
    adjustedProbability = Math.max(10, Math.min(90, adjustedProbability));

    // Calculate confidence
    const confidence = this.calculateConfidence(basePrediction, advancedFactors);

    return {
      winProbability: Math.round(adjustedProbability),
      confidence,
      factors: {
        base: basePrediction,
        advanced: advancedFactors,
        meta: metaFactors
      },
      insight: this.generateEnhancedInsight(adjustedProbability, basePrediction, advancedFactors)
    };
  }

  calculateConfidence(basePrediction, advancedFactors) {
    let confidence = 0;

    // Base data confidence
    if (basePrediction.overallWR !== 50) confidence += 20;
    if (basePrediction.turnWR !== 50) confidence += 15;
    if (basePrediction.matchupWR !== 50) confidence += 25;
    if (basePrediction.recentWR !== 50) confidence += 10;

    // Advanced factors confidence
    confidence += Math.abs(advancedFactors.streakFactor);
    confidence += Math.abs(advancedFactors.trendFactor);
    confidence += Math.abs(advancedFactors.familiarityFactor);
    confidence += Math.abs(advancedFactors.frequencyFactor);

    return Math.min(95, confidence);
  }

  generateEnhancedInsight(winProbability, basePrediction, advancedFactors) {
    let insight = "Based on comprehensive analysis, ";

    if (winProbability >= 70) {
      insight += "you have a very strong advantage. ";
    } else if (winProbability >= 60) {
      insight += "you have a solid advantage. ";
    } else if (winProbability >= 50) {
      insight += "the matchup is fairly even. ";
    } else if (winProbability >= 40) {
      insight += "you're at a slight disadvantage. ";
    } else {
      insight += "you're at a significant disadvantage. ";
    }

    // Add specific factors
    if (advancedFactors.streakFactor >= 5) {
      insight += "You're on a hot streak with this deck. ";
    } else if (advancedFactors.streakFactor <= -5) {
      insight += "You've been struggling recently with this deck. ";
    }

    if (advancedFactors.trendFactor >= 5) {
      insight += "Your performance with this deck is improving. ";
    } else if (advancedFactors.trendFactor <= -5) {
      insight += "Your performance with this deck has been declining. ";
    }

    insight += "Consider playing to your deck's strengths and adapting to your opponent's strategy.";

    return insight;
  }
}

module.exports = new PredictionService();
