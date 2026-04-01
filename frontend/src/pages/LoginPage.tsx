import { useMemo, useState } from "react";
import { Alert, Box, Button, Card, CardContent, Stack, Tab, Tabs, TextField, Typography } from "@mui/material";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../api/client";

type AuthMode = "login" | "signup";

export const LoginPage = () => {
  const navigate = useNavigate();
  const { login, signup } = useAuth();
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const title = useMemo(() => (mode === "login" ? "Welcome back" : "Create account"), [mode]);

  const validate = () => {
    const next: Record<string, string> = {};

    if (!email.trim()) {
      next.email = "Email is required";
    } else if (!/^\S+@\S+\.\S+$/.test(email)) {
      next.email = "Invalid email";
    }

    if (!password) {
      next.password = "Password is required";
    } else if (password.length < 8) {
      next.password = "Min 8 characters";
    }

    if (mode === "signup") {
      if (!/[A-Z]/.test(password)) {
        next.password = "Need 1 uppercase letter";
      }
      if (!/[0-9]/.test(password)) {
        next.password = "Need 1 number";
      }
      if (!name.trim()) {
        next.name = "Name is required";
      }
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setServerError(null);

    if (!validate()) return;

    setLoading(true);
    try {
      if (mode === "login") {
        await login(email.trim(), password);
      } else {
        await signup(name.trim(), email.trim(), password);
      }
      navigate("/tasks", { replace: true });
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        setServerError(error.message);
        if (error.fields) {
          setErrors((prev) => ({ ...prev, ...error.fields }));
        }
      } else {
        setServerError("Authentication failed");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box minHeight="100vh" display="grid" sx={{ placeItems: "center" }} px={2}>
      <Card sx={{ width: "100%", maxWidth: 460 }}>
        <CardContent>
          <Stack spacing={2} component="form" onSubmit={handleSubmit}>
            <Typography variant="h4" fontWeight={700}>
              TaskFlow
            </Typography>
            <Typography variant="body1">{title}</Typography>

            <Tabs value={mode} onChange={(_e, val: AuthMode) => setMode(val)}>
              <Tab label="Login" value="login" />
              <Tab label="Sign up" value="signup" />
            </Tabs>

            {mode === "signup" && (
              <TextField
                label="Name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                error={Boolean(errors.name)}
                helperText={errors.name}
                required
              />
            )}

            <TextField
              label="Email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              error={Boolean(errors.email)}
              helperText={errors.email}
              required
            />

            <TextField
              label="Password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              error={Boolean(errors.password)}
              helperText={errors.password}
              required
            />

            {serverError && <Alert severity="error">{serverError}</Alert>}

            <Button type="submit" variant="contained" disabled={loading}>
              {loading ? "Please wait..." : mode === "login" ? "Login" : "Create account"}
            </Button>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
};
