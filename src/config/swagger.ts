export const openApiDocument = {
  openapi: "3.1.0",
  info: {
    title: "Social Node API",
    version: "1.0.0",
    description: "Social Node API for accounts, posts, relationships, messaging, and moderation.",
  },
  servers: [{ url: "/api" }],
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
    },
  },
  paths: {
    "/auth/register": {
      post: {
        summary: "Register an account",
        requestBody: { required: true, content: { "application/json": { schema: { type: "object", required: ["email", "username", "password", "first_name", "last_name"], properties: { email: { type: "string", format: "email" }, username: { type: "string" }, password: { type: "string", format: "password" }, first_name: { type: "string" }, last_name: { type: "string" } } } } } },
        responses: { "201": { description: "Account created" }, "400": { description: "Validation failed" }, "409": { description: "Email or username already exists" } },
      },
    },
    "/auth/login": {
      post: { summary: "Login", responses: { "201": { description: "Authenticated; returns an access token and sets a refresh-token cookie" }, "400": { description: "Invalid credentials or input" } } },
    },
    "/auth/refresh-token": {
      post: { summary: "Rotate the refresh-token cookie", responses: { "200": { description: "Access token issued and refresh token rotated" }, "401": { description: "Missing, expired, revoked, or replayed refresh token" } } },
    },
    "/auth/logout": {
      delete: { summary: "Revoke the current refresh session", security: [{ bearerAuth: [] }], responses: { "200": { description: "Logged out" }, "401": { description: "Unauthenticated" } } },
    },
    "/password/forgot": {
      post: { summary: "Request a password-reset code", responses: { "202": { description: "Generic response that does not reveal whether the email exists" }, "429": { description: "Rate limit exceeded" } } },
    },
    "/password/reset": {
      post: { summary: "Reset password with a one-time six-digit code", responses: { "200": { description: "Password changed; refresh sessions revoked" }, "400": { description: "Invalid or expired code" }, "429": { description: "Rate limit exceeded" } } },
    },
    "/posts": {
      get: { summary: "List posts visible to the authenticated user", security: [{ bearerAuth: [] }], parameters: [{ in: "query", name: "page", schema: { type: "integer", minimum: 1 } }, { in: "query", name: "perPage", schema: { type: "integer", minimum: 1, maximum: 100 } }], responses: { "200": { description: "Paginated posts" }, "401": { description: "Unauthenticated" } } },
      post: { summary: "Create a post", security: [{ bearerAuth: [] }], responses: { "201": { description: "Created" }, "400": { description: "Validation failed" }, "401": { description: "Unauthenticated" } } },
    },
    "/posts/{id}": {
      get: { summary: "Retrieve a visible post", security: [{ bearerAuth: [] }], parameters: [{ in: "path", name: "id", required: true, schema: { type: "string" } }], responses: { "200": { description: "Post" }, "404": { description: "Not found or private" } } },
      put: { summary: "Update an owned post", security: [{ bearerAuth: [] }], parameters: [{ in: "path", name: "id", required: true, schema: { type: "string" } }], responses: { "200": { description: "Updated" }, "404": { description: "Not found or not owned" } } },
      delete: { summary: "Delete an owned post", security: [{ bearerAuth: [] }], parameters: [{ in: "path", name: "id", required: true, schema: { type: "string" } }], responses: { "200": { description: "Deleted" }, "404": { description: "Not found or not owned" } } },
    },
    "/posts/{id}/comments": {
      get: { summary: "List comments for a visible post", security: [{ bearerAuth: [] }], parameters: [{ in: "path", name: "id", required: true, schema: { type: "string" } }], responses: { "200": { description: "Paginated comments" }, "404": { description: "Post not found or private" } } },
      post: { summary: "Comment on a visible post", security: [{ bearerAuth: [] }], parameters: [{ in: "path", name: "id", required: true, schema: { type: "string" } }], responses: { "201": { description: "Comment created" }, "404": { description: "Post not found or private" } } },
    },
    "/conversations": {
      get: { summary: "List the authenticated user's conversations", security: [{ bearerAuth: [] }], responses: { "200": { description: "Conversations" }, "401": { description: "Unauthenticated" } } },
      post: { summary: "Send a message", security: [{ bearerAuth: [] }], responses: { "201": { description: "Persisted message" }, "400": { description: "Invalid message" }, "404": { description: "Recipient not found or blocked" } } },
    },
    "/moderation/reports": {
      post: { summary: "Report a user, post, or comment", security: [{ bearerAuth: [] }], responses: { "201": { description: "Report created" }, "409": { description: "Already reported" } } },
      get: { summary: "List reports (moderator/admin only)", security: [{ bearerAuth: [] }], responses: { "200": { description: "Report queue" }, "403": { description: "Moderator access required" } } },
    },
    "/moderation/reports/{reportId}": {
      patch: { summary: "Update report status (moderator/admin only)", security: [{ bearerAuth: [] }], parameters: [{ in: "path", name: "reportId", required: true, schema: { type: "string" } }], responses: { "200": { description: "Report updated" }, "403": { description: "Moderator access required" }, "404": { description: "Report not found" } } },
    },
  },
};
