const { gql } = require("graphql-tag");

// This schema mirrors the real frontend codebase's expected shape:
//   - signIn / signUp (not "login" / "signup") as mutation names
//   - SignIn response returns accessToken + refreshToken + token + user + success + message
//   - A refreshToken mutation to silently renew an expired accessToken
//
// Note on the duplicate-looking "accessToken" and "token" fields: the real
// frontend's SignInResponse type has both. In practice teams sometimes keep
// a legacy "token" field around for backward compatibility while migrating
// to a proper access/refresh pair — we replicate both fields here so the
// frontend code (which reads res.signIn.token AND res.signIn.accessToken)
// works untouched. We populate both with the same access token value.

const typeDefs = gql`
  type User {
    id: ID!
    name: String!
    email: String!
  }

  type SignInResult {
    success: Boolean!
    message: String!
    accessToken: String!
    refreshToken: String!
    token: String!
    user: User
  }

  type SignUpResult {
    success: Boolean!
    message: String!
  }

  type RefreshTokenResult {
    success: Boolean!
    message: String!
    accessToken: String!
    refreshToken: String!
  }

  type HomeData {
    message: String!
    secretNumber: Int!
    requestedAt: String!
  }

  input SignInInput {
    email: String!
    password: String!
  }

  input SignUpInput {
    name: String!
    email: String!
    password: String!
  }

  type Query {
    # Returns the currently logged-in user, or null if not authenticated.
    me: User

    # Protected: only an authenticated user (valid Bearer access token) can fetch this.
    home: HomeData!
  }

  type Mutation {
    signIn(input: SignInInput!): SignInResult!
    signUp(input: SignUpInput!): SignUpResult!
    refreshToken(refreshToken: String!): RefreshTokenResult!
  }
`;

module.exports = typeDefs;
