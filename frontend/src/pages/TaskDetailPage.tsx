import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogContent,
  DialogTitle,
  Skeleton,
  Stack,
  Typography,
} from "@mui/material";
import dayjs from "dayjs";
import { useNavigate, useParams } from "react-router-dom";
import { useTask } from "../hooks/useTask";
import { useAuth } from "../context/AuthContext";
import { api, ApiError } from "../api/client";
import type { User } from "../types";
import { TaskForm } from "../components/TaskForm";

export const TaskDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token, user } = useAuth();
  const { task, loading, error, reload } = useTask(id);
  const [users, setUsers] = useState<User[]>([]);
  const [editOpen, setEditOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    const loadUsers = async () => {
      if (!token) return;
      try {
        const payload = await api.listUsers(token);
        setUsers(payload.data);
      } catch {
        setUsers([]);
      }
    };

    void loadUsers();
  }, [token]);

  const canEdit = task && user && (user.role === "admin" || user.id === task.created_by);
  const canDelete = canEdit;

  const handleDelete = async () => {
    if (!token || !task || !canDelete) return;
    if (!window.confirm("Delete this task?")) return;

    setActionError(null);
    try {
      await api.deleteTask(token, task.id);
      navigate("/tasks", { replace: true });
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Delete failed");
    }
  };

  if (loading) {
    return (
      <Box>
        <Skeleton height={80} />
        <Skeleton height={80} />
      </Box>
    );
  }

  if (error) {
    return <Alert severity="error">{error}</Alert>;
  }

  if (!task) {
    return <Alert severity="warning">Task not found</Alert>;
  }

  return (
    <Stack spacing={2}>
      <Button variant="text" onClick={() => navigate("/tasks")}>Back to tasks</Button>

      <Card>
        <CardContent>
          <Stack spacing={1}>
            <Typography variant="h4" fontWeight={700}>
              {task.title}
            </Typography>
            <Typography>Status: {task.status}</Typography>
            <Typography>Priority: {task.priority}</Typography>
            <Typography>
              Due: {task.due_date ? dayjs(task.due_date).format("MMM D, YYYY HH:mm") : "Not set"}
            </Typography>
            <Typography>Assigned To: {task.assigned_to_name ?? "Unassigned"}</Typography>
            <Typography>Created By: {task.created_by_name ?? task.created_by}</Typography>
            <Typography>Description: {task.description || "No description"}</Typography>
          </Stack>
        </CardContent>
      </Card>

      {actionError && <Alert severity="error">{actionError}</Alert>}

      <Stack direction="row" spacing={2}>
        {canEdit && (
          <Button variant="contained" onClick={() => setEditOpen(true)}>
            Edit Task
          </Button>
        )}
        {canDelete && (
          <Button variant="outlined" color="error" onClick={handleDelete}>
            Delete Task
          </Button>
        )}
      </Stack>

      <Dialog open={editOpen} onClose={() => setEditOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Edit Task</DialogTitle>
        <DialogContent>
          <TaskForm
            users={users}
            initialTask={task}
            submitLabel="Save Changes"
            onSubmit={async (payload) => {
              if (!token || !task) return;
              try {
                await api.updateTask(token, task.id, payload);
                setEditOpen(false);
                await reload();
              } catch (err) {
                if (err instanceof ApiError) {
                  throw err;
                }
                throw new Error("Unable to update task");
              }
            }}
          />
        </DialogContent>
      </Dialog>
    </Stack>
  );
};
