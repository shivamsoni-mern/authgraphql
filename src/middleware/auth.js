const { verifyAccessToken } = require("../utils/jwt");

// This runs on EVERY GraphQL request (wired up in index.js via `context: ...`).
//
// The real frontend codebase sends the access token as a Bearer header:
//   Authorization: Bearer <accessToken>
// (set inside utils/graphql/index.ts's graphqlClient() on their side, reading
// the token from a cookie via next/headers in a Server Action, then forwarding
// it as a header — NOT relying on the browser auto-attaching a cookie to this
// GraphQL request directly). So our backend now reads the header instead.
//
// This is a deliberate change from the earlier httpOnly-cookie-only version:
// with Bearer auth, the GraphQL server itself doesn't care how the token
// reached the frontend (cookie, localStorage, wherever) — it only cares that
// a valid token was attached to THIS request's Authorization header.
function getUserFromRequest(req) {
  const authHeader = req.headers?.authorization || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice("Bearer ".length)
    : null;

  if (!token) {
    return null;
  }

  const decoded = verifyAccessToken(token);
  return decoded; // null if invalid/expired, or { userId, email, iat, exp } if valid
}

module.exports = { getUserFromRequest };
