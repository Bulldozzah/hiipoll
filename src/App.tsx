import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import Home from "./pages/Home";
import Auth from "./pages/Auth";
import PublicPolls from "./pages/PublicPolls";
import ClosedPolls from "./pages/ClosedPolls";
import VotePoll from "./pages/VotePoll";
import PollResults from "./pages/PollResults";
import AdminDashboard from "./pages/admin/AdminDashboard";
import CreatePoll from "./pages/admin/CreatePoll";
import ManagePolls from "./pages/admin/ManagePolls";
import PollStatistics from "./pages/admin/PollStatistics";
import AppLayout from "./components/AppLayout";
import NotFound from "./pages/NotFound";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/home" element={<Navigate to="/" replace />} />
            <Route path="/auth" element={<Auth />} />
            <Route 
              path="/polls" 
              element={
                <ProtectedRoute>
                  <AppLayout><PublicPolls /></AppLayout>
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/polls/closed" 
              element={
                <ProtectedRoute>
                  <AppLayout><ClosedPolls /></AppLayout>
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/polls/:pollId/vote" 
              element={
                <ProtectedRoute>
                  <AppLayout><VotePoll /></AppLayout>
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/polls/:pollId/results" 
              element={
                <ProtectedRoute>
                  <AppLayout><PollResults /></AppLayout>
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/admin/dashboard" 
              element={
                <ProtectedRoute requireAdmin>
                  <AppLayout><AdminDashboard /></AppLayout>
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/admin/create-poll" 
              element={
                <ProtectedRoute requireAdmin>
                  <AppLayout><CreatePoll /></AppLayout>
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/admin/manage-polls" 
              element={
                <ProtectedRoute requireAdmin>
                  <AppLayout><ManagePolls /></AppLayout>
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/admin/statistics" 
              element={
                <ProtectedRoute requireAdmin>
                  <AppLayout><PollStatistics /></AppLayout>
                </ProtectedRoute>
              } 
            />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
