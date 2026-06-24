const jwt = require("jsonwebtoken");

// Two token types, matching the access/refresh pattern used by the real
// frontend codebase:
//   - accessToken: short-lived (e.g. 15m), sent as "Authorization: Bearer <token>"
//     on every GraphQL request. This is what gets verified on each request.
//   - refreshToken: long-lived (e.g. 7d), used ONLY to silently get a new
//     accessToken when the old one expires, without forcing a full re-login.
// Keeping them separate means a leaked accessToken is only useful for a few
// minutes, while the refreshToken (used far less often) carries the longer
// session lifetime.

function generateAccessToken(user) {
  return jwt.sign(
    { userId: user._id, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || "15m" }
  );
}

function generateRefreshToken(user) {
  return jwt.sign(
    { userId: user._id, email: user.email },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d" }
  );
}

function verifyAccessToken(token) {
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    return null;
  }
}

function verifyRefreshToken(token) {
  try {
    return jwt.verify(token, process.env.JWT_REFRESH_SECRET);
  } catch (err) {
    return null;
  }
}

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
};
