const Session = require('../models/Session');

class SessionController {
  // Get all sessions for user
  async getSessions(req, res) {
    try {
      const sessions = await Session.find({ userId: req.user._id })
        .sort({ createdAt: -1 });
      
      res.json({
        success: true,
        data: sessions
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to fetch sessions',
        error: error.message
      });
    }
  }

  // Get single session
  async getSession(req, res) {
    try {
      const session = await Session.findOne({
        _id: req.params.id,
        userId: req.user._id
      });

      if (!session) {
        return res.status(404).json({
          success: false,
          message: 'Session not found'
        });
      }

      res.json({
        success: true,
        data: session
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to fetch session',
        error: error.message
      });
    }
  }

  // Create new session
  async createSession(req, res) {
    try {
      const sessionData = {
        ...req.body,
        userId: req.user._id
      };

      const session = new Session(sessionData);
      await session.save();

      res.status(201).json({
        success: true,
        data: session
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: 'Failed to create session',
        error: error.message
      });
    }
  }

  // Update session
  async updateSession(req, res) {
    try {
      const session = await Session.findOneAndUpdate(
        { _id: req.params.id, userId: req.user._id },
        { $set: req.body },
        { new: true, runValidators: true }
      );

      if (!session) {
        return res.status(404).json({
          success: false,
          message: 'Session not found'
        });
      }

      res.json({
        success: true,
        data: session
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: 'Failed to update session',
        error: error.message
      });
    }
  }

  // Delete session
  async deleteSession(req, res) {
    try {
      const session = await Session.findOneAndDelete({
        _id: req.params.id,
        userId: req.user._id
      });

      if (!session) {
        return res.status(404).json({
          success: false,
          message: 'Session not found'
        });
      }

      res.json({
        success: true,
        message: 'Session deleted successfully'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to delete session',
        error: error.message
      });
    }
  }

  // Add match to session
  async addMatch(req, res) {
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

      await session.addMatch(req.body);
      await session.save();

      const updatedSession = await Session.findById(session._id);
      
      res.status(201).json({
        success: true,
        data: updatedSession.matches[updatedSession.matches.length - 1]
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: 'Failed to add match',
        error: error.message
      });
    }
  }

  // Delete match from session
  async deleteMatch(req, res) {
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

      session.matches.id(req.params.matchId).remove();
      await session.save();

      res.json({
        success: true,
        message: 'Match deleted successfully'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to delete match',
        error: error.message
      });
    }
  }
}

module.exports = new SessionController();
