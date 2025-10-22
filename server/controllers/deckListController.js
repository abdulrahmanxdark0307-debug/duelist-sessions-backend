const DeckList = require('../models/DeckList');
const Session = require('../models/Session');

class DeckListController {
  // Get all deck lists for user
  async getDeckLists(req, res) {
    try {
      const deckLists = await DeckList.find({ userId: req.user._id })
        .sort({ createdAt: -1 });
      
      res.json({
        success: true,
        data: deckLists
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to fetch deck lists',
        error: error.message
      });
    }
  }

  // Create new deck list
  async createDeckList(req, res) {
    try {
      const deckListData = {
        ...req.body,
        userId: req.user._id
      };

      const deckList = new DeckList(deckListData);
      await deckList.save();

      res.status(201).json({
        success: true,
        data: deckList
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: 'Failed to create deck list',
        error: error.message
      });
    }
  }

  // Update deck list
  async updateDeckList(req, res) {
    try {
      const deckList = await DeckList.findOneAndUpdate(
        { _id: req.params.id, userId: req.user._id },
        { $set: req.body },
        { new: true, runValidators: true }
      );

      if (!deckList) {
        return res.status(404).json({
          success: false,
          message: 'Deck list not found'
        });
      }

      res.json({
        success: true,
        data: deckList
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: 'Failed to update deck list',
        error: error.message
      });
    }
  }

  // Delete deck list
  async deleteDeckList(req, res) {
    try {
      const deckList = await DeckList.findOneAndDelete({
        _id: req.params.id,
        userId: req.user._id
      });

      if (!deckList) {
        return res.status(404).json({
          success: false,
          message: 'Deck list not found'
        });
      }

      res.json({
        success: true,
        message: 'Deck list deleted successfully'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to delete deck list',
        error: error.message
      });
    }
  }

  // Update deck list statistics
  async updateDeckListStats(req, res) {
    try {
      const deckLists = await DeckList.find({ userId: req.user._id });
      const sessions = await Session.find({ userId: req.user._id });

      // Collect all matches
      const allMatches = sessions.flatMap(session => session.matches);

      // Update stats for each deck list
      for (const deckList of deckLists) {
        const deckMatches = allMatches.filter(match => match.deck === deckList.name);
        const stats = this.calculateDeckStats(deckMatches);
        
        await DeckList.findByIdAndUpdate(deckList._id, { stats });
      }

      const updatedDeckLists = await DeckList.find({ userId: req.user._id });
      
      res.json({
        success: true,
        data: updatedDeckLists
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to update deck list stats',
        error: error.message
      });
    }
  }

  calculateDeckStats(deckMatches) {
    if (deckMatches.length === 0) {
      return {
        matches: 0,
        wins: 0,
        overallWR: '0%',
        wrGoing1st: '0%',
        wrGoing2nd: '0%'
      };
    }

    const wins = deckMatches.filter(match => match.result === 'Win').length;
    const overallWR = Math.round(wins / deckMatches.length * 1000) / 10;
    
    const matches1st = deckMatches.filter(match => match.turn === '1st');
    const wins1st = matches1st.filter(match => match.result === 'Win').length;
    const wr1st = matches1st.length > 0 ? Math.round(wins1st / matches1st.length * 1000) / 10 : 0;
    
    const matches2nd = deckMatches.filter(match => match.turn === '2nd');
    const wins2nd = matches2nd.filter(match => match.result === 'Win').length;
    const wr2nd = matches2nd.length > 0 ? Math.round(wins2nd / matches2nd.length * 1000) / 10 : 0;

    return {
      matches: deckMatches.length,
      wins: wins,
      overallWR: `${overallWR}%`,
      wrGoing1st: `${wr1st}%`,
      wrGoing2nd: `${wr2nd}%`
    };
  }
}

module.exports = new DeckListController();
