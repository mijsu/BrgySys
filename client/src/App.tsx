import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import NotFound from "@/pages/not-found";
import LoginPage from "@/pages/login";
import DashboardPage from "@/pages/dashboard";
import ProfilePage from "@/pages/profile";
import RequestPage from "@/pages/request";
import ClearancesPage from "@/pages/clearances";
import ClearanceViewPage from "@/pages/clearance-view";
import ValidatePage from "@/pages/validate";
import RecordsPage from "@/pages/records";
import IntegrationsPage from "@/pages/integrations";
import SettingsPage from "@/pages/settings";

function AuthRedirect({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return null;
  }

  if (user) {
    return <Redirect to="/dashboard" />;
  }

  return <>{children}</>;
}

function Router() {
  return (
    <Switch>
      <Route path="/">
        <Redirect to="/login" />
      </Route>
      <Route path="/login">
        <AuthRedirect>
          <LoginPage />
        </AuthRedirect>
      </Route>
      <Route path="/dashboard">
        <ProtectedRoute>
          <DashboardPage />
        </ProtectedRoute>
      </Route>
      <Route path="/profile">
        <ProtectedRoute>
          <ProfilePage />
        </ProtectedRoute>
      </Route>
      <Route path="/request">
        <ProtectedRoute>
          <RequestPage />
        </ProtectedRoute>
      </Route>
      <Route path="/clearances">
        <ProtectedRoute>
          <ClearancesPage />
        </ProtectedRoute>
      </Route>
      <Route path="/clearance/:id">
        <ProtectedRoute>
          <ClearanceViewPage />
        </ProtectedRoute>
      </Route>
      <Route path="/validate">
        <ProtectedRoute allowedRoles={["staff", "admin"]}>
          <ValidatePage />
        </ProtectedRoute>
      </Route>
      <Route path="/records">
        <ProtectedRoute allowedRoles={["staff", "admin"]}>
          <RecordsPage />
        </ProtectedRoute>
      </Route>
      <Route path="/integrations">
        <ProtectedRoute allowedRoles={["staff", "admin"]}>
          <IntegrationsPage />
        </ProtectedRoute>
      </Route>
      <ProtectedRoute path="/settings" component={SettingsPage} allowedRoles={["admin"]} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <TooltipProvider>
            <Toaster />
            <Router />
          </TooltipProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;