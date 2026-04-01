import type { User, Task, PaginatedTasks } from "../types";

const API_BASE_URL = "http://localhost:3001";

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  token?: string | null;
  body?: unknown;
};

export class ApiError extends Error {
  status: number;
  fields?: Record<string, string>;

  constructor(message: string, status: number, fields?: Record<string, string>) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

const request = async <T>(path: string, options: RequestOptions = {}): Promise<T> => {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const isJson = response.headers.get("content-type")?.includes("application/json");
  const payload = isJson ? await response.json() : null;

  if (!response.ok) {
    throw new ApiError(payload?.error ?? "Request failed", response.status, payload?.fields);
  }

  return payload as T;
};

export const api = {
  signup: (data: { email: string; password: string; name: string }) =>
    request<{ token: string; user: User }>("/auth/signup", { method: "POST", body: data }),

  login: (data: { email: string; password: string }) =>
    request<{ token: string; user: User }>("/auth/login", { method: "POST", body: data }),

  me: (token: string) => request<{ user: User }>("/auth/me", { token }),

  listUsers: (token: string) => request<{ data: User[] }>("/users", { token }),

  listTasks: (token: string, query: URLSearchParams) =>
    request<PaginatedTasks>(`/tasks?${query.toString()}`, { token }),

  getTask: (token: string, id: string) => request<{ data: Task }>(`/tasks/${id}`, { token }),

  createTask: (
    token: string,
    payload: {
      title: string;
      description?: string;
      status?: string;
      priority?: string;
      dueDate?: string;
      assignedTo?: string;
    }
  ) => request<{ data: Task }>("/tasks", { method: "POST", token, body: payload }),

  updateTask: (token: string, id: string, payload: Record<string, unknown>) =>
    request<{ data: Task }>(`/tasks/${id}`, { method: "PUT", token, body: payload }),

  deleteTask: (token: string, id: string) => request<void>(`/tasks/${id}`, { method: "DELETE", token }),
};
