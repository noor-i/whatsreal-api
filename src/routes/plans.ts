import { Router, Request, Response } from "express";
import { db } from "../db";
import { validateUpdatePlan } from "../middleware/validation";
import { ApiResponse, Plan, User } from "../types";

const router = Router();

/**
 * GET /api/plans
 * Returns a summary of all distinct plan types and how many users are on each.
 */
router.get("/", (_req: Request, res: Response) => {
  const users = db.getAll();
  const summary: Record<string, { count: number; activeCount: number }> = {};

  for (const user of users) {
    const { type, status } = user.plan;
    if (!summary[type]) summary[type] = { count: 0, activeCount: 0 };
    summary[type].count++;
    if (status === "active") summary[type].activeCount++;
  }

  res.json({ success: true, data: summary });
});

/**
 * GET /api/users/:id/plan
 * Returns the plan for a specific user.
 */
router.get("/users/:id/plan", (req: Request, res: Response<ApiResponse<Plan>>) => {
  const user = db.findById(req.params.id);
  if (!user) {
    res.status(404).json({ success: false, message: `User ${req.params.id} not found` });
    return;
  }
  res.json({ success: true, data: user.plan });
});

/**
 * PATCH /api/users/:id/plan
 * Updates one or more fields of a user's plan.
 * Body: any subset of { type, status, description, features }
 */
router.patch(
  "/users/:id/plan",
  validateUpdatePlan,
  (req: Request, res: Response<ApiResponse<User>>) => {
    const user = db.findById(req.params.id);
    if (!user) {
      res.status(404).json({ success: false, message: `User ${req.params.id} not found` });
      return;
    }

    const { type, status, description, features } = req.body;
    const updatedPlan: Plan = {
      ...user.plan,
      ...(type !== undefined && { type }),
      ...(status !== undefined && { status }),
      ...(description !== undefined && { description }),
      ...(features !== undefined && { features: { ...user.plan.features, ...features } }),
    };

    const updated = db.update(req.params.id, { plan: updatedPlan });
    res.json({ success: true, data: updated! });
  }
);

/**
 * PUT /api/users/:id/plan/status
 * Convenience endpoint — quickly toggle a plan to active or inactive.
 * Body: { status: "active" | "inactive" }
 */
router.put(
  "/users/:id/plan/status",
  (req: Request, res: Response<ApiResponse<User>>) => {
    const user = db.findById(req.params.id);
    if (!user) {
      res.status(404).json({ success: false, message: `User ${req.params.id} not found` });
      return;
    }

    const { status } = req.body;
    if (!["active", "inactive"].includes(status)) {
      res.status(400).json({ success: false, message: 'status must be "active" or "inactive"' });
      return;
    }

    const updated = db.update(req.params.id, {
      plan: { ...user.plan, status },
    });
    res.json({ success: true, data: updated! });
  }
);

export default router;
