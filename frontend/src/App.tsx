import { Navigate, Route, Routes } from "react-router-dom";
import {
  AppBar,
  Avatar,
  Box,
  Button,
  Chip,
  Container,
  Stack,
  Toolbar,
  Typography,
} from "@mui/material";
import { useAuth } from "./context/AuthContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { LoginPage } from "./pages/LoginPage";
import { TaskListPage } from "./pages/TaskListPage";
import { TaskDetailPage } from "./pages/TaskDetailPage";

const Shell = ({ children }: { children: React.ReactNode }) => {
  const { user, logout } = useAuth();
  const initials = user?.name?.slice(0, 1).toUpperCase() ?? "U";

  return (
    <>
      <AppBar
        position="sticky"
        color="transparent"
        elevation={0}
        sx={{
          backgroundColor: "rgba(248, 250, 252, 0.72)",
          backdropFilter: "blur(18px)",
          borderBottom: "1px solid rgba(15, 23, 42, 0.08)",
        }}
      >
        <Container maxWidth="xl">
          <Toolbar disableGutters sx={{ py: 1.5 }}>
            <Stack direction="row" alignItems="center" spacing={1.5} sx={{ flexGrow: 1 }}>
              <Box
                sx={{
                  width: 14,
                  height: 14,
                  borderRadius: "50%",
                  background: "linear-gradient(135deg, #0f766e 0%, #f59e0b 100%)",
                  boxShadow: "0 0 0 6px rgba(15, 118, 110, 0.12)",
                }}
              />
              <Box>
                <Typography variant="h5" fontWeight={800} letterSpacing={-0.8}>
                  TaskFlow
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Task coordination workspace
                </Typography>
              </Box>
            </Stack>

            <Stack direction="row" spacing={1.5} alignItems="center">
              <Chip
                avatar={<Avatar sx={{ bgcolor: "primary.main", color: "white" }}>{initials}</Avatar>}
                label={user?.name ?? "User"}
                variant="outlined"
                sx={{
                  height: 42,
                  borderRadius: 999,
                  bgcolor: "rgba(255,255,255,0.72)",
                  borderColor: "rgba(15, 23, 42, 0.08)",
                }}
              />
              <Button
                variant="outlined"
                color="primary"
                onClick={logout}
                sx={{ borderRadius: 999, px: 2.25 }}
              >
                Logout
              </Button>
            </Stack>
          </Toolbar>
        </Container>
      </AppBar>

      <Container maxWidth="xl" sx={{ py: 3 }}>
        {children}
      </Container>
    </>
  );
};

function App() {
  return (
    <Box>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/tasks"
          element={
            <ProtectedRoute>
              <Shell>
                <TaskListPage />
              </Shell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/tasks/:id"
          element={
            <ProtectedRoute>
              <Shell>
                <TaskDetailPage />
              </Shell>
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/tasks" replace />} />
      </Routes>
    </Box>
  );
}

export default App;
