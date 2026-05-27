/**
 * Tests for the application's HTTP health check and unknown-route behavior.
 *
 * - Verifies `GET /health` responds with 200 and a success message.
 * - Ensures unknown paths return a 404 and a failure flag.
 */
import request from "supertest";
import app from "../src/app";

describe("GET /health", () => {
  it("returns 200 with success flag", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toMatch(/running/i);
  });
});

describe("Unknown routes", () => {
  it("returns 404 for unrecognised paths", async () => {
    const res = await request(app).get("/api/nonexistent");
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});
