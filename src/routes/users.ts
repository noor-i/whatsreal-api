import { Router, Request, Response } from "express";
import { db } from "../db";
import { validateCreateUser } from "../middleware/validation";
import { ApiResponse, PaginatedResponse, User } from "../types";

const router = Router();

/**
 * GET /api/users
 * Returns all users with optional filtering and pagination.
 *
 * Query params:
 *   plan    – filter by plan type (lite | basic | premium | ultimate)
 *   status  – filter by plan status (active | inactive)
 *   page    – page number (default 1)
 *   limit   – results per page (default 10)
 */
router.get("/", (req: Request, res: Response<PaginatedResponse<User>>) => {
  let users = db.getAll();

  const { plan, status } = req.query;
  if (typeof plan === "string") users = users.filter((u) => u.plan.type === plan);
  if (typeof status === "string") users = users.filter((u) => u.plan.status === status);

  const page = Math.max(1, parseInt(req.query.page as string) || 1);
  const limit = Math.max(1, Math.min(100, parseInt(req.query.limit as string) || 10));
  const total = users.length;
  const paginated = users.slice((page - 1) * limit, page * limit);

  res.json({ success: true, data: paginated, total, page, limit });
});

/**
 * GET /api/users/:id
 * Returns a single user by ID.
 */
router.get("/:id", (req: Request, res: Response<ApiResponse<User>>) => {
  const user = db.findById(req.params.id);
  if (!user) {
    res.status(404).json({ success: false, message: `User ${req.params.id} not found` });
    return;
  }
  res.json({ success: true, data: user });
});

/**
 * POST /api/users
 * Creates a new user.
 * Body: { name, email, age, plan }
 */
router.post("/", validateCreateUser, (req: Request, res: Response<ApiResponse<User>>) => {
  const { name, email, age, plan } = req.body;
  const user = db.create({ name, email, age, plan });
  res.status(201).json({ success: true, data: user });
});

/**
 * PUT /api/users/:id
 * Replaces user top-level fields (name, email, age).
 * Body: any subset of { name, email, age }
 */
router.put("/:id", (req: Request, res: Response<ApiResponse<User>>) => {
  const existing = db.findById(req.params.id);
  if (!existing) {
    res.status(404).json({ success: false, message: `User ${req.params.id} not found` });
    return;
  }

  const { name, email, age } = req.body;
  const patch: Partial<Pick<User, "name" | "email" | "age">> = {};
  if (name !== undefined) patch.name = name;
  if (email !== undefined) patch.email = email;
  if (age !== undefined) patch.age = age;

  const updated = db.update(req.params.id, patch);
  res.json({ success: true, data: updated! });
});

/**
 * DELETE /api/users/:id
 * Deletes a user by ID.
 */
router.delete("/:id", (req: Request, res: Response<ApiResponse<null>>) => {
  const deleted = db.delete(req.params.id);
  if (!deleted) {
    res.status(404).json({ success: false, message: `User ${req.params.id} not found` });
    return;
  }
  res.json({ success: true, message: `User ${req.params.id} deleted successfully` });
});

export default router;
