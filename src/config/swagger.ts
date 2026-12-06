export const openApiDocument = {
  openapi: "3.1.0",
  info: {
    title: "Social Node API",
    version: "1.0.0",
    description: "A production-oriented social media backend API",
  },
  servers: [{ url: "/api" }],
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
    },
  },
  security: [{ bearerAuth: [] }],
  paths: {
    "/auth/register": {
      post: { summary: "Register a user", responses: { "201": { description: "Registered" } } },
    },
    "/auth/login": {
      post: { summary: "Login", responses: { "201": { description: "Authenticated" } } },
    },
    "/posts": {
      get: { summary: "List posts", responses: { "200": { description: "Posts" } } },
      post: { summary: "Create a post", responses: { "201": { description: "Created" } } },
    },
    "/conversations": {
      get: { summary: "List conversations", responses: { "200": { description: "Conversations" } } },
      post: { summary: "Send a message", responses: { "201": { description: "Created" } } },
    },
  },
};
