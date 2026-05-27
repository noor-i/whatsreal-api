/**
 * Validation middleware for incoming request bodies.
 *
 * - `validateCreateUser` ensures a complete user payload is present and well-formed
 *   (name, email, age, and a fully-specified plan with features).
 * - `validateUpdatePlan` validates partial plan updates (only present fields).
 * - On validation failure these middlewares respond with HTTP 400 and an
 *   aggregated error message; otherwise they call `next()`.
 */
import { Request, Response, NextFunction } from "express";
import { PlanType, PlanStatus } from "../types";

const VALID_PLAN_TYPES: PlanType[] = ["lite", "basic", "premium", "ultimate"];
const VALID_PLAN_STATUSES: PlanStatus[] = ["active", "inactive"];

export function validateCreateUser(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const { name, email, age, plan } = req.body;
  const errors: string[] = [];

  if (!name || typeof name !== "string" || name.trim() === "") {
    errors.push("name is required and must be a non-empty string");
  }
  if (!email || typeof email !== "string" || !/^\S+@\S+\.\S+$/.test(email)) {
    errors.push("email is required and must be a valid email address");
  }
  if (age === undefined || typeof age !== "number" || age < 0 || age > 130) {
    errors.push("age is required and must be a number between 0 and 130");
  }
  if (!plan || typeof plan !== "object") {
    errors.push("plan is required and must be an object");
  } else {
    if (!VALID_PLAN_TYPES.includes(plan.type)) {
      errors.push(`plan.type must be one of: ${VALID_PLAN_TYPES.join(", ")}`);
    }
    if (!VALID_PLAN_STATUSES.includes(plan.status)) {
      errors.push(`plan.status must be one of: ${VALID_PLAN_STATUSES.join(", ")}`);
    }
    if (!plan.description || typeof plan.description !== "string") {
      errors.push("plan.description is required");
    }
    if (!plan.features || typeof plan.features !== "object") {
      errors.push("plan.features is required");
    } else {
      const { conferenceCalling, callWaiting, voicemail } = plan.features;
      if (typeof conferenceCalling !== "boolean") errors.push("plan.features.conferenceCalling must be boolean");
      if (typeof callWaiting !== "boolean") errors.push("plan.features.callWaiting must be boolean");
      if (typeof voicemail !== "boolean") errors.push("plan.features.voicemail must be boolean");
    }
  }

  if (errors.length > 0) {
    res.status(400).json({ success: false, message: errors.join("; ") });
    return;
  }
  next();
}

export function validateUpdatePlan(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const { type, status, description, features } = req.body;
  const errors: string[] = [];

  if (type !== undefined && !VALID_PLAN_TYPES.includes(type)) {
    errors.push(`plan.type must be one of: ${VALID_PLAN_TYPES.join(", ")}`);
  }
  if (status !== undefined && !VALID_PLAN_STATUSES.includes(status)) {
    errors.push(`plan.status must be one of: ${VALID_PLAN_STATUSES.join(", ")}`);
  }
  if (description !== undefined && typeof description !== "string") {
    errors.push("plan.description must be a string");
  }
  if (features !== undefined) {
    if (typeof features !== "object") {
      errors.push("plan.features must be an object");
    } else {
      const { conferenceCalling, callWaiting, voicemail } = features;
      if (conferenceCalling !== undefined && typeof conferenceCalling !== "boolean") errors.push("plan.features.conferenceCalling must be boolean");
      if (callWaiting !== undefined && typeof callWaiting !== "boolean") errors.push("plan.features.callWaiting must be boolean");
      if (voicemail !== undefined && typeof voicemail !== "boolean") errors.push("plan.features.voicemail must be boolean");
    }
  }

  if (errors.length > 0) {
    res.status(400).json({ success: false, message: errors.join("; ") });
    return;
  }
  next();
}
