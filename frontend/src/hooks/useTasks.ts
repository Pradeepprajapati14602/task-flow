import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "../api/client";
import { useAuth } from "../context/AuthContext";
import type { PaginatedTasks } from "../types";

type TaskQuery = {
  page: number;
  limit: number;
  status: string;
  priority: string;
  sortBy: string;
  order: "asc" | "desc";
  search: string;
};

const defaultQuery: TaskQuery = {
  page: 1,
  limit: 10,
  status: "",
  priority: "",
  sortBy: "created_at",
  order: "desc",
  search: "",
};

export const useTasks = () => {
  const { token } = useAuth();
  const [query, setQuery] = useState<TaskQuery>(defaultQuery);
  const [result, setResult] = useState<PaginatedTasks | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTasks = useCallback(async () => {
    if (!token) return;

    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      params.set("page", String(query.page));
      params.set("limit", String(query.limit));
      params.set("sortBy", query.sortBy);
      params.set("order", query.order);
      if (query.status) params.set("status", query.status);
      if (query.priority) params.set("priority", query.priority);
      if (query.search) params.set("search", query.search);

      const payload = await api.listTasks(token, params);
      setResult(payload);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Failed to load tasks");
      }
    } finally {
      setLoading(false);
    }
  }, [token, query]);

  useEffect(() => {
    void fetchTasks();
  }, [fetchTasks]);

  return {
    query,
    setQuery,
    result,
    loading,
    error,
    refetch: fetchTasks,
  };
};
