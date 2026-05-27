/**
 * Tests for the plans-related API endpoints.
 *
 * Covers:
 * - `GET /api/plans` summary and counts
 * - `GET /api/plans/users/:id/plan` fetching a user's plan
 * - `PATCH /api/plans/users/:id/plan` partial updates and validation
 * - `PUT /api/plans/users/:id/plan/status` activation/deactivation
 * - Validation and error cases (400/404 responses)
 */
import request from "supertest";
import app from "../src/app";
import { db } from "../src/db";

beforeEach(() => db.reset());

const JANE_ID = "a9f08ef3-345d-4a59-93a7-849ff39da26d";   // basic / active
const SAM_ID = "b243cf01-00d9-4992-911d-ae4a3fafb18c";     // premium / inactive
const UNKNOWN_ID = "00000000-0000-0000-0000-000000000000";

// ---------------------------------------------------------------------------
// GET /api/plans
// ---------------------------------------------------------------------------
describe("GET /api/plans", () => {
  it("returns a plan-type summary with counts", async () => {
    const res = await request(app).get("/api/plans");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const data = res.body.data;
    // All four plan types should be present
    expect(data).toHaveProperty("lite");
    expect(data).toHaveProperty("basic");
    expect(data).toHaveProperty("premium");
    expect(data).toHaveProperty("ultimate");
  });

  it("correctly counts users per plan type", async () => {
    const res = await request(app).get("/api/plans");
    const data = res.body.data;
    expect(data.lite.count).toBe(3);    // Justin, Gordan, Mitov
    expect(data.basic.count).toBe(4);   // Jane, Wendy, Casey, Krystal
    expect(data.premium.count).toBe(2); // Tom, Sam
    expect(data.ultimate.count).toBe(1); // Boyega
  });

  it("correctly counts active users per plan type", async () => {
    const res = await request(app).get("/api/plans");
    const data = res.body.data;
    expect(data.premium.activeCount).toBe(1); // Tom only (Sam is inactive)
    expect(data.basic.activeCount).toBe(3);   // Jane, Casey, Krystal (Wendy inactive)
  });
});

// ---------------------------------------------------------------------------
// GET /api/plans/users/:id/plan
// ---------------------------------------------------------------------------
describe("GET /api/plans/users/:id/plan", () => {
  it("returns the plan for an existing user", async () => {
    const res = await request(app).get(`/api/plans/users/${JANE_ID}/plan`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.type).toBe("basic");
    expect(res.body.data.status).toBe("active");
    expect(res.body.data).toHaveProperty("features");
  });

  it("returns 404 for an unknown user", async () => {
    const res = await request(app).get(`/api/plans/users/${UNKNOWN_ID}/plan`);
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// PATCH /api/plans/users/:id/plan
// ---------------------------------------------------------------------------
describe("PATCH /api/plans/users/:id/plan", () => {
  it("updates plan type and status", async () => {
    const res = await request(app)
      .patch(`/api/plans/users/${JANE_ID}/plan`)
      .send({ type: "ultimate", status: "inactive" });
    expect(res.status).toBe(200);
    expect(res.body.data.plan.type).toBe("ultimate");
    expect(res.body.data.plan.status).toBe("inactive");
    // Other plan fields should be unchanged
    expect(res.body.data.plan.features.voicemail).toBe(true);
  });

  it("partially updates plan features without overwriting other features", async () => {
    const res = await request(app)
      .patch(`/api/plans/users/${JANE_ID}/plan`)
      .send({ features: { callWaiting: true } });
    expect(res.status).toBe(200);
    const { features } = res.body.data.plan;
    expect(features.callWaiting).toBe(true);
    expect(features.conferenceCalling).toBe(true); // original value preserved
    expect(features.voicemail).toBe(true);           // original value preserved
  });

  it("returns 400 for an invalid plan type", async () => {
    const res = await request(app)
      .patch(`/api/plans/users/${JANE_ID}/plan`)
      .send({ type: "enterprise" });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/plan.type/);
  });

  it("returns 400 for a non-boolean feature value", async () => {
    const res = await request(app)
      .patch(`/api/plans/users/${JANE_ID}/plan`)
      .send({ features: { callWaiting: "yes" } });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/boolean/);
  });

  it("returns 404 for unknown user", async () => {
    const res = await request(app)
      .patch(`/api/plans/users/${UNKNOWN_ID}/plan`)
      .send({ type: "lite" });
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// PUT /api/plans/users/:id/plan/status
// ---------------------------------------------------------------------------
describe("PUT /api/plans/users/:id/plan/status", () => {
  it("activates an inactive plan", async () => {
    const res = await request(app)
      .put(`/api/plans/users/${SAM_ID}/plan/status`)
      .send({ status: "active" });
    expect(res.status).toBe(200);
    expect(res.body.data.plan.status).toBe("active");
  });

  it("deactivates an active plan", async () => {
    const res = await request(app)
      .put(`/api/plans/users/${JANE_ID}/plan/status`)
      .send({ status: "inactive" });
    expect(res.status).toBe(200);
    expect(res.body.data.plan.status).toBe("inactive");
  });

  it("returns 400 for an invalid status value", async () => {
    const res = await request(app)
      .put(`/api/plans/users/${JANE_ID}/plan/status`)
      .send({ status: "pending" });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("returns 404 for unknown user", async () => {
    const res = await request(app)
      .put(`/api/plans/users/${UNKNOWN_ID}/plan/status`)
      .send({ status: "active" });
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});
