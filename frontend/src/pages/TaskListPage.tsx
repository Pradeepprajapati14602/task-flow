import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import AddIcon from "@mui/icons-material/Add";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import { useAuth } from "../context/AuthContext";
import { useTasks } from "../hooks/useTasks";
import { api, ApiError } from "../api/client";
import type { User } from "../types";
import { TaskForm } from "../components/TaskForm";

export const TaskListPage = () => {
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const { result, query, setQuery, loading, error, refetch } = useTasks();
  const [createOpen, setCreateOpen] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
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

  const canDelete = (createdBy: string) => user?.role === "admin" || user?.id === createdBy;

  const handleQuickComplete = async (taskId: string) => {
    if (!token) return;
    setActionError(null);
    try {
      await api.updateTask(token, taskId, { status: "done" });
      await refetch();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Failed to update task");
    }
  };

  const handleDelete = async (taskId: string, createdBy: string) => {
    if (!token || !canDelete(createdBy)) return;
    if (!window.confirm("Delete this task?")) return;

    setActionError(null);
    try {
      await api.deleteTask(token, taskId);
      await refetch();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Failed to delete task");
    }
  };

  const rows = useMemo(() => result?.data ?? [], [result]);

  return (
    <Stack spacing={2}>
      <Stack direction={{ xs: "column", md: "row" }} justifyContent="space-between" gap={2}>
        <Typography variant="h4" fontWeight={700}>
          Tasks
        </Typography>
        <Button
          startIcon={<AddIcon />}
          variant="contained"
          onClick={() => setCreateOpen(true)}
        >
          Add Task
        </Button>
      </Stack>

      <Paper sx={{ p: 2 }}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
          <FormControl fullWidth>
            <InputLabel>Status</InputLabel>
            <Select
              value={query.status}
              label="Status"
              onChange={(event) => setQuery((prev) => ({ ...prev, page: 1, status: event.target.value }))}
            >
              <MenuItem value="">All</MenuItem>
              <MenuItem value="todo">Todo</MenuItem>
              <MenuItem value="in_progress">In progress</MenuItem>
              <MenuItem value="done">Done</MenuItem>
            </Select>
          </FormControl>

          <FormControl fullWidth>
            <InputLabel>Priority</InputLabel>
            <Select
              value={query.priority}
              label="Priority"
              onChange={(event) =>
                setQuery((prev) => ({ ...prev, page: 1, priority: event.target.value }))
              }
            >
              <MenuItem value="">All</MenuItem>
              <MenuItem value="low">Low</MenuItem>
              <MenuItem value="medium">Medium</MenuItem>
              <MenuItem value="high">High</MenuItem>
            </Select>
          </FormControl>

          <FormControl fullWidth>
            <InputLabel>Sort By</InputLabel>
            <Select
              value={query.sortBy}
              label="Sort By"
              onChange={(event) => setQuery((prev) => ({ ...prev, sortBy: event.target.value }))}
            >
              <MenuItem value="created_at">Created</MenuItem>
              <MenuItem value="updated_at">Updated</MenuItem>
              <MenuItem value="title">Title</MenuItem>
              <MenuItem value="status">Status</MenuItem>
              <MenuItem value="priority">Priority</MenuItem>
              <MenuItem value="due_date">Due date</MenuItem>
            </Select>
          </FormControl>

          <FormControl fullWidth>
            <InputLabel>Order</InputLabel>
            <Select
              value={query.order}
              label="Order"
              onChange={(event) =>
                setQuery((prev) => ({ ...prev, order: event.target.value as "asc" | "desc" }))
              }
            >
              <MenuItem value="asc">Asc</MenuItem>
              <MenuItem value="desc">Desc</MenuItem>
            </Select>
          </FormControl>
        </Stack>

        <TextField
          fullWidth
          label="Search by title"
          value={query.search}
          sx={{ mt: 2 }}
          onChange={(event) => setQuery((prev) => ({ ...prev, page: 1, search: event.target.value }))}
        />
      </Paper>

      {error && <Alert severity="error">{error}</Alert>}
      {actionError && <Alert severity="error">{actionError}</Alert>}

      <Paper>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Title</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Priority</TableCell>
              <TableCell>Due</TableCell>
              <TableCell>Assigned To</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading && rows.length === 0 ? (
              <>
                <TableRow>
                  <TableCell colSpan={6}><Skeleton height={35} /></TableCell>
                </TableRow>
                <TableRow>
                  <TableCell colSpan={6}><Skeleton height={35} /></TableCell>
                </TableRow>
                <TableRow>
                  <TableCell colSpan={6}><Skeleton height={35} /></TableCell>
                </TableRow>
              </>
            ) : (
              rows.map((task) => (
                <TableRow key={task.id} hover>
                  <TableCell>{task.title}</TableCell>
                  <TableCell>{task.status}</TableCell>
                  <TableCell>{task.priority}</TableCell>
                  <TableCell>{task.due_date ? dayjs(task.due_date).format("MMM D, YYYY HH:mm") : "-"}</TableCell>
                  <TableCell>{task.assigned_to_name ?? "Unassigned"}</TableCell>
                  <TableCell align="right">
                    <IconButton onClick={() => navigate(`/tasks/${task.id}`)}>
                      <EditIcon />
                    </IconButton>
                    <IconButton
                      color="success"
                      onClick={() => handleQuickComplete(task.id)}
                      disabled={task.status === "done"}
                    >
                      <CheckCircleIcon />
                    </IconButton>
                    {canDelete(task.created_by) && (
                      <IconButton color="error" onClick={() => handleDelete(task.id, task.created_by)}>
                        <DeleteIcon />
                      </IconButton>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Paper>

      <Stack direction="row" justifyContent="space-between">
        <Button
          variant="outlined"
          onClick={() => setQuery((prev) => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
          disabled={(result?.meta.page ?? 1) <= 1}
        >
          Previous
        </Button>
        <Typography>
          Page {result?.meta.page ?? 1} / {result?.meta.totalPages ?? 1} ({result?.meta.total ?? 0} items)
        </Typography>
        <Button
          variant="outlined"
          onClick={() => setQuery((prev) => ({ ...prev, page: prev.page + 1 }))}
          disabled={(result?.meta.page ?? 1) >= (result?.meta.totalPages ?? 1)}
        >
          Next
        </Button>
      </Stack>

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Create Task</DialogTitle>
        <DialogContent sx={{ py: 2 }}>
          <TaskForm
            users={users}
            submitLabel="Create"
            onSubmit={async (payload) => {
              if (!token) return;
              try {
                await api.createTask(token, {
                  title: String(payload.title ?? ""),
                  description: (payload.description as string | null) ?? undefined,
                  status: (payload.status as string | undefined) ?? undefined,
                  priority: (payload.priority as string | undefined) ?? undefined,
                  dueDate: (payload.dueDate as string | null) ?? undefined,
                  assignedTo: (payload.assignedTo as string | null) ?? undefined,
                });
                setCreateOpen(false);
                await refetch();
              } catch (error) {
                if (error instanceof ApiError) {
                  throw error;
                }
                throw new Error("Unable to create task");
              }
            }}
          />
        </DialogContent>
      </Dialog>
    </Stack>
  );
};
