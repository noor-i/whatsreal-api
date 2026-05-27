/**
 * Tests for user-related API endpoints.
 *
 * Covers:
 * - `GET /api/users` listing, filtering, and pagination
 * - `GET /api/users/:id` fetching a single user
 * - `POST /api/users` creation and validation errors
 * - `PUT /api/users/:id` updates
 * - `DELETE /api/users/:id` deletions and 404 cases
 */
import request from "supertest";
import app from "../src/app";
import { db } from "../src/db";

// Reset the in-memory store before every test so tests are fully isolated
beforeEach(() => db.reset());

const JANE_ID = "a9f08ef3-345d-4a59-93a7-849ff39da26d";
const UNKNOWN_ID = "00000000-0000-0000-0000-000000000000";

// ---------------------------------------------------------------------------
// GET /api/users
// ---------------------------------------------------------------------------
describe("GET /api/users", () => {
  it("returns all users with success flag and pagination meta", async () => {
    const res = await request(app).get("/api/users");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.total).toBe(10);
    expect(res.body.page).toBe(1);
    expect(res.body.limit).toBe(10);
  });

  it("filters users by plan type", async () => {
    const res = await request(app).get("/api/users?plan=lite");
    expect(res.status).toBe(200);
    expect(res.body.data.every((u: any) => u.plan.type === "lite")).toBe(true);
    expect(res.body.total).toBe(3); // Justin, Gordan, Mitov
  });

  it("filters users by plan status", async () => {
    const res = await request(app).get("/api/users?status=inactive");
    expect(res.status).toBe(200);
    expect(res.body.data.every((u: any) => u.plan.status === "inactive")).toBe(true);
    expect(res.body.total).toBe(2); // Wendy, Sam
  });

  it("combines plan type and status filters", async () => {
    const res = await request(app).get("/api/users?plan=premium&status=inactive");
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1); // Sam Best
    expect(res.body.data[0].name).toBe("Sam Best");
  });

  it("paginates results correctly", async () => {
    const res = await request(app).get("/api/users?page=2&limit=3");
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(3);
    expect(res.body.page).toBe(2);
    expect(res.body.limit).toBe(3);
  });

  it("returns empty array for a plan type with no users", async () => {
    const res = await request(app).get("/api/users?plan=ultimate&status=inactive");
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(0);
    expect(res.body.data).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// GET /api/users/:id
// ---------------------------------------------------------------------------
describe("GET /api/users/:id", () => {
  it("returns the correct user for a valid id", async () => {
    const res = await request(app).get(`/api/users/${JANE_ID}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe("Jane Smith");
    expect(res.body.data.id).toBe(JANE_ID);
  });

  it("returns 404 for an unknown id", async () => {
    const res = await request(app).get(`/api/users/${UNKNOWN_ID}`);
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// POST /api/users
// ---------------------------------------------------------------------------
describe("POST /api/users", () => {
  const validPayload = {
    name: "Test User",
    email: "test@example.com",
    age: 30,
    plan: {
      type: "basic",
      status: "active",
      description: "The Basics Package",
      features: { conferenceCalling: true, callWaiting: false, voicemail: true },
    },
  };

  it("creates a new user and returns 201 with the created resource", async () => {
    const res = await request(app).post("/api/users").send(validPayload);
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe("Test User");
    expect(res.body.data.id).toBeDefined();

    // Verify it persists
    const getRes = await request(app).get(`/api/users/${res.body.data.id}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.data.email).toBe("test@example.com");
  });

  it("returns 400 when name is missing", async () => {
    const { name, ...body } = validPayload;
    const res = await request(app).post("/api/users").send(body);
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/name/);
  });

  it("returns 400 when email is invalid", async () => {
    const res = await request(app)
      .post("/api/users")
      .send({ ...validPayload, email: "not-an-email" });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/email/);
  });

  it("returns 400 when age is missing", async () => {
    const { age, ...body } = validPayload;
    const res = await request(app).post("/api/users").send(body);
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/age/);
  });

  it("returns 400 when plan type is invalid", async () => {
    const res = await request(app)
      .post("/api/users")
      .send({ ...validPayload, plan: { ...validPayload.plan, type: "gold" } });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/plan.type/);
  });

  it("returns 400 when plan features are missing", async () => {
    const { features, ...planWithoutFeatures } = validPayload.plan;
    const res = await request(app)
      .post("/api/users")
      .send({ ...validPayload, plan: planWithoutFeatures });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/features/);
  });
});

// ---------------------------------------------------------------------------
// PUT /api/users/:id
// ---------------------------------------------------------------------------
describe("PUT /api/users/:id", () => {
  it("updates user fields successfully", async () => {
    const res = await request(app)
      .put(`/api/users/${JANE_ID}`)
      .send({ name: "Jane Doe", age: 28 });
    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe("Jane Doe");
    expect(res.body.data.age).toBe(28);
    expect(res.body.data.email).toBe("main.jane@gmail.com"); // unchanged
  });

  it("returns 404 for unknown user", async () => {
    const res = await request(app)
      .put(`/api/users/${UNKNOWN_ID}`)
      .send({ name: "Ghost" });
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// DELETE /api/users/:id
// ---------------------------------------------------------------------------
describe("DELETE /api/users/:id", () => {
  it("deletes an existing user", async () => {
    const res = await request(app).delete(`/api/users/${JANE_ID}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    // Confirm gone
    const getRes = await request(app).get(`/api/users/${JANE_ID}`);
    expect(getRes.status).toBe(404);
  });

  it("returns 404 when user does not exist", async () => {
    const res = await request(app).delete(`/api/users/${UNKNOWN_ID}`);
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});
