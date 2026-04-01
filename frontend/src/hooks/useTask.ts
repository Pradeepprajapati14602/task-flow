import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "../api/client";
import { useAuth } from "../context/AuthContext";
import type { Task } from "../types";

export const useTask = (taskId?: string) => {
  const { token } = useAuth();
  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token || !taskId) return;

    setLoading(true);
    setError(null);

    try {
      const payload = await api.getTask(token, taskId);
      setTask(payload.data);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Failed to load task");
      }
    } finally {
      setLoading(false);
    }
  }, [taskId, token]);

  useEffect(() => {
    void load();
  }, [load]);

  return { task, setTask, loading, error, reload: load };
};
