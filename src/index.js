require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const { ApolloServer } = require("@apollo/server");
const { expressMiddleware } = require("@apollo/server/express4");

const typeDefs = require("./schema/typeDefs");
const resolvers = require("./resolvers");
const { getUserFromRequest } = require("./middleware/auth");

async function startServer() {
  const app = express();

  // No `credentials: true` needed here anymore — we're not relying on the
  // browser auto-attaching cookies cross-origin. The frontend instead reads
  // its stored token (from a js-cookie cookie, written client-side after
  // signIn) and sends it explicitly as an Authorization: Bearer header on
  // every GraphQL request. CORS just needs to allow the frontend's origin.
  app.use(
    cors({
      origin: process.env.CLIENT_URL || "http://localhost:3000",
    })
  );

  app.use(express.json());

  const apolloServer = new ApolloServer({
    typeDefs,
    resolvers,
  });

  await apolloServer.start();

  app.use(
    "/graphql",
    expressMiddleware(apolloServer, {
      // `context` runs on every request. We decode the Authorization header
      // here once, so every resolver can simply check `context.user`.
      context: async ({ req }) => {
        const user = getUserFromRequest(req);
        return { req, user };
      },
    })
  );

  // Connect to MongoDB Atlas
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected successfully");
  } catch (err) {
    console.error("MongoDB connection error:", err.message);
    process.exit(1);
  }

  const PORT = process.env.PORT || 4000;
  app.listen(PORT, () => {
    console.log(`Server ready at http://localhost:${PORT}/graphql`);
  });
}

startServer();
