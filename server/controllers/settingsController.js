const Settings = require('../models/Settings');

class SettingsController {
  // Get user settings
  async getSettings(req, res) {
    try {
      let settings = await Settings.findOne({ userId: req.user._id });
      
      if (!settings) {
        // Create default settings if not exists
        settings = await Settings.createDefault(req.user._id);
      }

      res.json({
        success: true,
        data: settings
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to fetch settings',
        error: error.message
      });
    }
  }

  // Update user settings
  async updateSettings(req, res) {
    try {
      let settings = await Settings.findOne({ userId: req.user._id });
      
      if (!settings) {
        settings = await Settings.createDefault(req.user._id);
      }

      settings.set(req.body);
      await settings.save();

      res.json({
        success: true,
        data: settings
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: 'Failed to update settings',
        error: error.message
      });
    }
  }
}

module.exports = new SettingsController();
