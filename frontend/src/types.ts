export type UserRole = "admin" | "user";

export type TaskStatus = "todo" | "in_progress" | "done";
export type TaskPriority = "low" | "medium" | "high";

export type User = {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  created_at: string;
};

export type Task = {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  assigned_to: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  assigned_to_name?: string | null;
  assigned_to_email?: string | null;
  created_by_name?: string | null;
  created_by_email?: string | null;
};

export type PaginatedTasks = {
  data: Task[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export type FieldErrors = Record<string, string>;
