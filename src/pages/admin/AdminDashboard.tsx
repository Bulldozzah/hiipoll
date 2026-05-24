import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LayoutDashboard, Vote, Calendar, CheckCircle, FileText, PlusCircle, Eye } from "lucide-react";
import { Link } from "react-router-dom";
import { format } from "date-fns";

const AdminDashboard = () => {
  const [stats, setStats] = useState({
    activePolls: 0,
    totalVotes: 0,
    scheduledPolls: 0,
    closedPolls: 0,
  });
  const [recentPolls, setRecentPolls] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const { data: polls, error: pollsError } = await supabase
        .from("polls")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(5);

      if (pollsError) throw pollsError;

      const activePolls = polls?.filter(p => p.status === "active").length || 0;
      const scheduledPolls = polls?.filter(p => p.status === "scheduled").length || 0;
      const closedPolls = polls?.filter(p => p.status === "closed").length || 0;
      const totalVotes = polls?.reduce((sum, p) => sum + (p.total_votes || 0), 0) || 0;

      setStats({
        activePolls,
        totalVotes,
        scheduledPolls,
        closedPolls,
      });

      setRecentPolls(polls || []);
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      active: "bg-green-100 text-green-800",
      scheduled: "bg-blue-100 text-blue-800",
      draft: "bg-gray-100 text-gray-800",
      closed: "bg-red-100 text-red-800",
    };
    return colors[status] || "bg-gray-100 text-gray-800";
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="mt-2 text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-8 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
              <LayoutDashboard className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-foreground">Admin Dashboard</h1>
              <p className="text-muted-foreground">Manage polls and view analytics</p>
            </div>
          </div>
          <Button asChild>
            <Link to="/admin/create-poll">
              <PlusCircle className="mr-2 h-4 w-4" />
              Create Poll
            </Link>
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-6 mb-8 md:grid-cols-2 lg:grid-cols-4">
          <Card className="shadow-card">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Active Polls</CardTitle>
              <Vote className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-foreground">{stats.activePolls}</div>
              <p className="text-xs text-muted-foreground mt-1">Currently running</p>
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Votes</CardTitle>
              <CheckCircle className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-foreground">{stats.totalVotes}</div>
              <p className="text-xs text-muted-foreground mt-1">Across all polls</p>
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Scheduled Polls</CardTitle>
              <Calendar className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-foreground">{stats.scheduledPolls}</div>
              <p className="text-xs text-muted-foreground mt-1">Upcoming polls</p>
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Completed</CardTitle>
              <FileText className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-foreground">{stats.closedPolls}</div>
              <p className="text-xs text-muted-foreground mt-1">Closed polls</p>
            </CardContent>
          </Card>
        </div>

        {/* Recent Polls */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>Recent Polls</CardTitle>
          </CardHeader>
          <CardContent>
            {recentPolls.length === 0 ? (
              <div className="text-center py-8">
                <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No polls created yet</p>
                <Button asChild className="mt-4">
                  <Link to="/admin/create-poll">Create Your First Poll</Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {recentPolls.map((poll) => (
                  <div
                    key={poll.id}
                    className="flex items-center justify-between rounded-lg border border-border bg-card p-4"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-card-foreground">{poll.title}</h3>
                        <Badge className={getStatusColor(poll.status)}>
                          {poll.status}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Vote className="h-3 w-3" />
                          {poll.total_votes} votes
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {format(new Date(poll.start_date), "MMM d")} - {format(new Date(poll.end_date), "MMM d, yyyy")}
                        </span>
                      </div>
                    </div>
                    <Button asChild variant="outline" size="sm">
                      <Link to={`/polls/${poll.id}/results`}>
                        <Eye className="mr-2 h-4 w-4" />
                        View Results
                      </Link>
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminDashboard;