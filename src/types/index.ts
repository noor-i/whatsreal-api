/**
 * Central TypeScript types used across the API.
 *
 * - Defines the shape of Plan and User objects stored in the in-memory database.
 * - Exposes generic response shapes (`ApiResponse`, `PaginatedResponse`) used by
 *   routes and tests to ensure consistent responses.
 * - Keeps all shared domain types in one place so routes, middleware and tests
 *   can import them rather than redefining the shapes locally.
 */
export type PlanType = "lite" | "basic" | "premium" | "ultimate";
export type PlanStatus = "active" | "inactive";

export interface PlanFeatures {
  conferenceCalling: boolean;
  callWaiting: boolean;
  voicemail: boolean;
}

export interface Plan {
  type: PlanType;
  status: PlanStatus;
  description: string;
  features: PlanFeatures;
}

export interface User {
  id: string;
  name: string;
  email: string;
  age: number;
  plan: Plan;
}

export interface Database {
  users: User[];
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  total: number;
  page: number;
  limit: number;
}
