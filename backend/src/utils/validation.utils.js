const { validationResult } = require('express-validator');

function checkValidation(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ message: errors.array()[0].msg === 'Invalid value' ? 'Champ invalide : ' + errors.array()[0].path : errors.array()[0].msg, errors: errors.array() });
  }
  next();
}

module.exports = {
  checkValidation,
};
