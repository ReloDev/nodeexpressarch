const jwt = require('jsonwebtoken');

const jwtConfig = {
  secret: process.env.JWT_SECRET,
  algorithm: process.env.JWT_ALGORITHM || 'HS256',
  expiresIn: '24h'
};

const verifyToken = (token) => {
  return new Promise((resolve, reject) => {
    jwt.verify(token, jwtConfig.secret, { algorithms: [jwtConfig.algorithm] }, (err, decoded) => {
      if (err) {
        reject(err);
      } else {
        resolve(decoded);
      }
    });
  });
};

const signToken = (payload) => {
  return jwt.sign(payload, jwtConfig.secret, {
    algorithm: jwtConfig.algorithm,
    expiresIn: jwtConfig.expiresIn
  });
};

module.exports = {
  jwtConfig,
  verifyToken,
  signToken
};