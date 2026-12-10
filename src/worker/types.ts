import type { ParentUser } from "../shared/types.ts";

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  run<T = Record<string, unknown>>(): Promise<{ success: boolean; meta: Record<string, unknown>; results?: T[] }>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[]; success: boolean; meta: Record<string, unknown> }>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = unknown>(statements: D1PreparedStatement[]): Promise<Array<{ results: T[]; success: boolean }>>;
}

export interface Env {
  DB: D1Database;
  ASSETS?: {
    fetch(request: Request): Promise<Response>;
  };
}

export interface AppVariables {
  parent: ParentUser;
}
