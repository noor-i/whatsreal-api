import { User } from "./types";
import data from "../db.json";

// Load users from db.json at startup
let store: User[] = (data.users as User[]).map((u) => ({ ...u }));

export const db = {
  /** Return a fresh copy of all users */
  getAll(): User[] {
    return store.map((u) => ({ ...u }));
  },

  /** Find one user by id */
  findById(id: string): User | undefined {
    return store.find((u) => u.id === id);
  },

  /** Insert a new user; generates a UUID if none supplied */
  create(payload: Omit<User, "id"> & { id?: string }): User {
    const user: User = { id: payload.id ?? crypto.randomUUID(), ...payload };
    store.push(user);
    return { ...user };
  },

  /** Replace a user's top-level fields (partial update) */
  update(id: string, patch: Partial<Omit<User, "id">>): User | undefined {
    const idx = store.findIndex((u) => u.id === id);
    if (idx === -1) return undefined;
    store[idx] = { ...store[idx], ...patch };
    return { ...store[idx] };
  },

  /** Remove a user by id; returns true if found & deleted */
  delete(id: string): boolean {
    const before = store.length;
    store = store.filter((u) => u.id !== id);
    return store.length < before;
  },

  /** Reset store to the original db.json data (used in tests) */
  reset(): void {
    store = (data.users as User[]).map((u) => ({ ...u }));
  },
};
