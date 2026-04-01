import { useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
} from "@mui/material";
import dayjs from "dayjs";
import type { Task, TaskPriority, TaskStatus, User } from "../types";

type TaskFormValues = {
  title: string;
  description: string;
  dueDate: string;
  priority: TaskPriority;
  status: TaskStatus;
  assignedTo: string;
};

type TaskFormProps = {
  users: User[];
  initialTask?: Task;
  submitLabel: string;
  onSubmit: (payload: Record<string, unknown>) => Promise<void>;
};

const isIsoDateTime = (value: string) => !Number.isNaN(Date.parse(value));

export const TaskForm = ({ users, initialTask, submitLabel, onSubmit }: TaskFormProps) => {
  const [values, setValues] = useState<TaskFormValues>({
    title: initialTask?.title ?? "",
    description: initialTask?.description ?? "",
    dueDate: initialTask?.due_date ? dayjs(initialTask.due_date).format("YYYY-MM-DDTHH:mm") : "",
    priority: (initialTask?.priority ?? "medium") as TaskPriority,
    status: (initialTask?.status ?? "todo") as TaskStatus,
    assignedTo: initialTask?.assigned_to ?? "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const titleLabel = useMemo(() => (initialTask ? "Update Task" : "Create Task"), [initialTask]);

  const validate = () => {
    const next: Record<string, string> = {};
    if (!values.title.trim()) {
      next.title = "Title is required";
    } else if (values.title.trim().length > 200) {
      next.title = "Max 200 characters";
    }

    if (values.description.length > 2000) {
      next.description = "Max 2000 characters";
    }

    if (values.dueDate) {
      const isoValue = new Date(values.dueDate).toISOString();
      if (!isIsoDateTime(isoValue)) {
        next.dueDate = "Due date must be valid";
      }
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setServerError(null);

    if (!validate()) {
      return;
    }

    const payload: Record<string, unknown> = {
      title: values.title.trim(),
      description: values.description.trim() || null,
      priority: values.priority,
      status: values.status,
      dueDate: values.dueDate ? new Date(values.dueDate).toISOString() : null,
      assignedTo: values.assignedTo || null,
    };

    setSubmitting(true);
    try {
      await onSubmit(payload);
    } catch (error: unknown) {
      if (typeof error === "object" && error && "fields" in error) {
        const fields = (error as { fields?: Record<string, string> }).fields;
        if (fields) {
          setErrors((prev) => ({ ...prev, ...fields }));
        }
      }
      setServerError(error instanceof Error ? error.message : "Failed to save task");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box component="form" onSubmit={handleSubmit} sx={{ py: 2 }}>
      <Stack spacing={2}>
        <TextField
          label={titleLabel}
          value={values.title}
          onChange={(event) => setValues((prev) => ({ ...prev, title: event.target.value }))}
          error={Boolean(errors.title)}
          helperText={errors.title}
          required
        />

        <TextField
          label="Description"
          value={values.description}
          onChange={(event) => setValues((prev) => ({ ...prev, description: event.target.value }))}
          error={Boolean(errors.description)}
          helperText={errors.description}
          multiline
          minRows={3}
        />

        <TextField
          label="Due Date"
          type="datetime-local"
          value={values.dueDate}
          onChange={(event) => setValues((prev) => ({ ...prev, dueDate: event.target.value }))}
          error={Boolean(errors.dueDate)}
          helperText={errors.dueDate}
          InputLabelProps={{ shrink: true }}
        />

        <FormControl>
          <InputLabel id="priority-label">Priority</InputLabel>
          <Select
            labelId="priority-label"
            label="Priority"
            value={values.priority}
            onChange={(event) =>
              setValues((prev) => ({ ...prev, priority: event.target.value as TaskPriority }))
            }
          >
            <MenuItem value="low">Low</MenuItem>
            <MenuItem value="medium">Medium</MenuItem>
            <MenuItem value="high">High</MenuItem>
          </Select>
        </FormControl>

        <FormControl>
          <InputLabel id="status-label">Status</InputLabel>
          <Select
            labelId="status-label"
            label="Status"
            value={values.status}
            onChange={(event) =>
              setValues((prev) => ({ ...prev, status: event.target.value as TaskStatus }))
            }
          >
            <MenuItem value="todo">Todo</MenuItem>
            <MenuItem value="in_progress">In progress</MenuItem>
            <MenuItem value="done">Done</MenuItem>
          </Select>
        </FormControl>

        <FormControl>
          <InputLabel id="assignee-label">Assigned To</InputLabel>
          <Select
            labelId="assignee-label"
            label="Assigned To"
            value={values.assignedTo}
            onChange={(event) =>
              setValues((prev) => ({ ...prev, assignedTo: event.target.value as string }))
            }
          >
            <MenuItem value="">Unassigned</MenuItem>
            {users.map((user) => (
              <MenuItem key={user.id} value={user.id}>
                {user.name} ({user.email})
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        {serverError && <Alert severity="error">{serverError}</Alert>}

        <Button type="submit" variant="contained" disabled={submitting}>
          {submitting ? "Saving..." : submitLabel}
        </Button>
      </Stack>
    </Box>
  );
};
