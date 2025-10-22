const validateSession = (req, res, next) => {
  const { name } = req.body;
  
  if (!name || name.trim().length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Session name is required'
    });
  }
  
  if (name.length > 100) {
    return res.status(400).json({
      success: false,
      message: 'Session name too long'
    });
  }
  
  next();
};

const validateMatch = (req, res, next) => {
  const { deck, opp, result } = req.body;
  
  if (!deck || !opp || !result) {
    return res.status(400).json({
      success: false,
      message: 'Deck, opponent deck, and result are required'
    });
  }
  
  if (!['Win', 'Loss'].includes(result)) {
    return res.status(400).json({
      success: false,
      message: 'Result must be either "Win" or "Loss"'
    });
  }
  
  if (req.body.turn && !['1st', '2nd', ''].includes(req.body.turn)) {
    return res.status(400).json({
      success: false,
      message: 'Turn must be either "1st", "2nd", or empty'
    });
  }
  
  next();
};

const validateDeckList = (req, res, next) => {
  const { name } = req.body;
  
  if (!name || name.trim().length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Deck list name is required'
    });
  }
  
  if (name.length > 50) {
    return res.status(400).json({
      success: false,
      message: 'Deck list name too long'
    });
  }
  
  next();
};

const validateUser = (req, res, next) => {
  const { username, email, password } = req.body;
  
  if (!username || username.trim().length < 3) {
    return res.status(400).json({
      success: false,
      message: 'Username must be at least 3 characters long'
    });
  }
  
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({
      success: false,
      message: 'Valid email is required'
    });
  }
  
  if (!password || password.length < 6) {
    return res.status(400).json({
      success: false,
      message: 'Password must be at least 6 characters long'
    });
  }
  
  next();
};

module.exports = {
  validateSession,
  validateMatch,
  validateDeckList,
  validateUser
};
