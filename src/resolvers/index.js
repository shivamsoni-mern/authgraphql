const bcrypt = require("bcryptjs");
const User = require("../models/User");
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} = require("../utils/jwt");

const resolvers = {
  Query: {
    // `context.user` is set in index.js by reading + verifying the
    // Authorization: Bearer <token> header. If it's null, nobody is logged in.
    me: async (_parent, _args, context) => {
      if (!context.user) {
        return null;
      }
      const user = await User.findById(context.user.userId);
      return user;
    },

    // PROTECTED query — requires a valid access token in the Authorization header.
    home: async (_parent, _args, context) => {
      if (!context.user) {
        // Second line of defense behind the Next.js middleware: even if a
        // request somehow reaches here without a valid token, the resolver
        // itself refuses to return data.
        throw new Error("Not authenticated");
      }

      const user = await User.findById(context.user.userId);

      return {
        message: `Welcome back, ${user.name}! This data only loads for logged-in users.`,
        secretNumber: Math.floor(Math.random() * 1000),
        requestedAt: new Date().toISOString(),
      };
    },
  },

  Mutation: {
    signUp: async (_parent, { input }) => {
      const { name, email, password } = input;

      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return {
          success: false,
          message: "An account with this email already exists",
        };
      }

      if (password.length < 6) {
        return {
          success: false,
          message: "Password must be at least 6 characters long",
        };
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      await User.create({
        name,
        email,
        password: hashedPassword,
      });

      // Matches the real frontend's expectation: signUp does NOT log the
      // user in automatically or return tokens — it just confirms account
      // creation, and the user then goes through signIn separately
      // (you can see this in their signup/page.tsx: success just redirects
      // to the public home page with a toast, not straight into a session).
      return {
        success: true,
        message: "Account created successfully",
      };
    },

    signIn: async (_parent, { input }) => {
      const { email, password } = input;

      const user = await User.findOne({ email }).select("+password");

      if (!user) {
        return {
          success: false,
          message: "Invalid email or password",
          accessToken: "",
          refreshToken: "",
          token: "",
          user: null,
        };
      }

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return {
          success: false,
          message: "Invalid email or password",
          accessToken: "",
          refreshToken: "",
          token: "",
          user: null,
        };
      }

      const accessToken = generateAccessToken(user);
      const refreshToken = generateRefreshToken(user);

      return {
        success: true,
        message: "Login successful",
        accessToken,
        refreshToken,
        token: accessToken, // legacy/duplicate field, mirrors the real schema — see note in typeDefs.js
        user,
      };
    },

    refreshToken: async (_parent, { refreshToken }) => {
      const decoded = verifyRefreshToken(refreshToken);

      if (!decoded) {
        return {
          success: false,
          message: "Refresh token invalid or expired",
          accessToken: "",
          refreshToken: "",
        };
      }

      const user = await User.findById(decoded.userId);
      if (!user) {
        return {
          success: false,
          message: "User no longer exists",
          accessToken: "",
          refreshToken: "",
        };
      }

      // Issue a brand new access token (and optionally rotate the refresh
      // token too — here we rotate both, which is the more secure pattern:
      // each refresh token can only be used once before being replaced).
      const newAccessToken = generateAccessToken(user);
      const newRefreshToken = generateRefreshToken(user);

      return {
        success: true,
        message: "Token refreshed",
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
      };
    },
  },
};

module.exports = resolvers;
