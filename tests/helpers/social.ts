import request from "supertest";
import app from "../../src/index.ts";

let sequence = 0;

export const nextPayload = (prefix = "user") => {
    sequence += 1;
    const id = `${Date.now()}_${sequence}`;

    return {
        first_name: "Test",
        last_name: prefix,
        username: `${prefix}_${id}`,
        email: `${prefix}_${id}@example.com`,
        password: "Password123!",
    };
};

export const registerTestUser = async (prefix = "user") => {
    const payload = nextPayload(prefix);
    const response = await request(app)
        .post("/api/auth/register")
        .send(payload);

    if (response.status !== 201) {
        throw new Error(`Could not register test user: ${response.status} ${JSON.stringify(response.body)}`);
    }

    return {
        payload,
        token: response.body.token as string,
        user: response.body.user,
    };
};

export const authPost = (token: string, url: string, body: Record<string, unknown> = {}) =>
    request(app).post(url).set("Authorization", `Bearer ${token}`).send(body);

export const authGet = (token: string, url: string) =>
    request(app).get(url).set("Authorization", `Bearer ${token}`);

export const authPut = (token: string, url: string, body: Record<string, unknown> = {}) =>
    request(app).put(url).set("Authorization", `Bearer ${token}`).send(body);

export const authPatch = (token: string, url: string, body: Record<string, unknown> = {}) =>
    request(app).patch(url).set("Authorization", `Bearer ${token}`).send(body);

export const authDelete = (token: string, url: string, body: Record<string, unknown> = {}) =>
    request(app).delete(url).set("Authorization", `Bearer ${token}`).send(body);

export const createTestPost = async (token: string, caption = "Test post") => {
    const response = await authPost(token, "/api/posts", { caption });

    if (response.status !== 201) {
        throw new Error(`Could not create test post: ${response.status} ${JSON.stringify(response.body)}`);
    }

    return response.body.post;
};
