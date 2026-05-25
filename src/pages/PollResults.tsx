import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { BarChart3, Download, PieChart as PieChartIcon, Shield, TrendingUp, Users, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";

interface PollOption {
  id: string;
  option_text: string;
  image_url?: string | null;
  vote_count: number;
}

interface Poll {
  id: string;
  title: string;
  description: string | null;
  category: string;
  total_votes: number;
  status: string;
  start_date: string | null;
  end_date: string | null;
  organization: string | null;
  collect_demographics?: boolean | null;
  required_demographics?: boolean | null;
  demographics_visibility?: string;
}

type DemographicCounts = Record<string, number>;

const PollResults = () => {
  const { pollId } = useParams();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  
  const [poll, setPoll] = useState<Poll | null>(null);
  const [options, setOptions] = useState<PollOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [demographics, setDemographics] = useState<{
    age: DemographicCounts;
    gender: DemographicCounts;
    location: DemographicCounts;
    profession: DemographicCounts;
  } | null>(null);

  useEffect(() => {
    if (pollId) {
      fetchPollResults();
    }
  }, [pollId]);

  const backPath = isAdmin ? "/admin/dashboard" : "/polls";

  const fetchPollResults = async () => {
    try {
      const { data: pollData, error: pollError } = await (supabase as any)
        .from("polls")
        .select("id, title, description, category, total_votes, status, start_date, end_date, organization, collect_demographics, required_demographics, demographics_visibility")
        .eq("id", pollId)
        .single();

      if (pollError) throw pollError;

      setPoll(pollData as Poll);

      const { data: optionsData, error: optionsError } = await (supabase as any)
        .from("poll_options")
        .select("*")
        .eq("poll_id", pollId)
        .order("vote_count", { ascending: false });

      if (optionsError) throw optionsError;
      setOptions(optionsData || []);

      const demographicsEnabled = !!(pollData?.collect_demographics || pollData?.required_demographics);
      if (demographicsEnabled) {
        const { data: votesData, error: votesError } = await (supabase as any)
          .from("votes")
          .select("id")
          .eq("poll_id", pollId);

        if (votesError) throw votesError;

        const voteIds = (votesData || []).map((v) => v.id);

        if (voteIds.length === 0) {
          setDemographics({ age: {}, gender: {}, location: {}, profession: {} });
          return;
        }

        const { data: demoRows, error: demoError } = await (supabase as any)
          .from("vote_demographics")
          .select("age_range, gender, location, profession")
          .in("vote_id", voteIds);

        if (demoError) throw demoError;

        const age: DemographicCounts = {};
        const gender: DemographicCounts = {};
        const location: DemographicCounts = {};
        const profession: DemographicCounts = {};

        (demoRows || []).forEach((row: any) => {
          if (row.age_range) age[row.age_range] = (age[row.age_range] || 0) + 1;
          if (row.gender) gender[row.gender] = (gender[row.gender] || 0) + 1;
          if (row.location) location[row.location] = (location[row.location] || 0) + 1;
          if (row.profession) profession[row.profession] = (profession[row.profession] || 0) + 1;
        });

        setDemographics({ age, gender, location, profession });
      } else {
        setDemographics(null);
      }
    } catch (error) {
      console.error("Error fetching poll results:", error);
      toast.error("Failed to load results");
      navigate(backPath);
    } finally {
      setLoading(false);
    }
  };

  const getPercentage = (voteCount: number) => {
    if (!poll?.total_votes || poll.total_votes === 0) return 0;
    return (voteCount / poll.total_votes) * 100;
  };

  const getWinner = () => {
    if (options.length === 0) return null;
    return options.reduce((prev, current) => 
      prev.vote_count > current.vote_count ? prev : current
    );
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto" />
          <p className="mt-2 text-muted-foreground">Loading results...</p>
        </div>
      </div>
    );
  }

  if (!poll) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="pt-6 text-center">
            <p className="text-muted-foreground">Poll not found</p>
            <Button onClick={() => navigate(backPath)} className="mt-4">
              Back
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const winner = getWinner();

  const getStatusMeta = (status: string) => {
    const meta: Record<string, { label: string; badgeClassName: string; dotClassName: string }> = {
      active: {
        label: "Active",
        badgeClassName: "border-green-200 bg-green-50 text-green-700",
        dotClassName: "bg-green-500",
      },
      scheduled: {
        label: "Scheduled",
        badgeClassName: "border-blue-200 bg-blue-50 text-blue-700",
        dotClassName: "bg-blue-500",
      },
      draft: {
        label: "Draft",
        badgeClassName: "border-gray-200 bg-gray-50 text-gray-700",
        dotClassName: "bg-gray-500",
      },
      closed: {
        label: "Closed",
        badgeClassName: "border-slate-200 bg-slate-50 text-slate-700",
        dotClassName: "bg-slate-500",
      },
    };

    return (
      meta[status] || {
        label: status,
        badgeClassName: "border-gray-200 bg-gray-50 text-gray-700",
        dotClassName: "bg-gray-500",
      }
    );
  };

  const handleExportCsv = () => {
    if (!poll) return;

    const totalVotes = poll.total_votes || 0;
    const rows = options.map((opt) => {
      const pct = totalVotes > 0 ? (opt.vote_count / totalVotes) * 100 : 0;
      return {
        option: opt.option_text,
        votes: opt.vote_count,
        percentage: pct.toFixed(1),
      };
    });

    const header = ["Option", "Votes", "Percentage"];
    const csv = [
      header.join(","),
      ...rows.map((r) => [`"${String(r.option).replace(/"/g, '""')}"`, r.votes, r.percentage].join(",")),
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${poll.title}-results.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const pieData = options.map((opt) => ({
    name: opt.option_text,
    value: opt.vote_count || 0,
  }));

  const barData = options
    .slice()
    .sort((a, b) => b.vote_count - a.vote_count)
    .map((opt) => ({
      name: opt.option_text,
      votes: opt.vote_count || 0,
      percentage: getPercentage(opt.vote_count),
    }));

  const pieColors = ["#3b82f6", "#8b5cf6", "#ec4899", "#f97316", "#eab308", "#22c55e"];

  const demographicsEnabled = !!(poll?.collect_demographics || poll?.required_demographics);
  const demographicsVisible = demographicsEnabled && (poll?.demographics_visibility === 'public' || isAdmin);
  const demographicsHasData =
    demographicsVisible &&
    !!demographics &&
    (Object.keys(demographics.age).length > 0 ||
      Object.keys(demographics.gender).length > 0 ||
      Object.keys(demographics.location).length > 0 ||
      Object.keys(demographics.profession).length > 0);

  const getSortedEntries = (counts: DemographicCounts) => {
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  };

  return (
    <div className="min-h-screen bg-background py-8 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <Button variant="ghost" onClick={() => navigate(backPath)} className="mt-1">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-foreground">Poll Results</h1>
              <p className="text-muted-foreground">Detailed analytics and insights</p>
            </div>
          </div>

          {isAdmin && (
            <Button variant="outline" onClick={handleExportCsv}>
              <Download className="mr-2 h-4 w-4" />
              Export
            </Button>
          )}
        </div>

        <Card className="mb-6 border-primary/10 bg-gradient-to-r from-primary/5 to-primary/10">
          <CardContent className="pt-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary" className="capitalize">{poll.category}</Badge>
                  <div className="inline-flex items-center gap-2 rounded-lg border border-primary/20 bg-background/60 px-3 py-1">
                    <Shield className="h-3 w-3 text-primary" />
                    <span className="text-xs font-medium text-primary">Verified Results</span>
                  </div>
                </div>

                <div className="text-2xl font-bold text-foreground">{poll.title}</div>
                {poll.description && <div className="text-sm text-muted-foreground">{poll.description}</div>}
              </div>

              <div className="flex items-center justify-between gap-3 md:flex-col md:items-end">
                <Badge variant="outline" className={`gap-2 ${getStatusMeta(poll.status).badgeClassName}`}>
                  <span className={`inline-block h-2 w-2 rounded-full ${getStatusMeta(poll.status).dotClassName}`} />
                  {getStatusMeta(poll.status).label}
                </Badge>
              </div>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border bg-background/60 p-4">
                <div className="text-xs text-muted-foreground">Total Votes</div>
                <div className="mt-1 text-2xl font-bold text-foreground">{poll.total_votes || 0}</div>
              </div>
              <div className="rounded-lg border bg-background/60 p-4">
                <div className="text-xs text-muted-foreground">Start Date</div>
                <div className="mt-1 text-2xl font-bold text-foreground">
                  {poll.start_date ? format(new Date(poll.start_date), "MMM d, yyyy") : "-"}
                </div>
              </div>
              <div className="rounded-lg border bg-background/60 p-4">
                <div className="text-xs text-muted-foreground">End Date</div>
                <div className="mt-1 text-2xl font-bold text-foreground">
                  {poll.end_date ? format(new Date(poll.end_date), "MMM d, yyyy") : "-"}
                </div>
              </div>
              <div className="rounded-lg border bg-background/60 p-4">
                <div className="text-xs text-muted-foreground">Organization</div>
                <div className="mt-1 text-2xl font-bold text-foreground">{poll.organization || "N/A"}</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Vote Distribution
              </CardTitle>
              <CardDescription>Votes per option</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Results */}
              {options.map((option) => {
                const percentage = getPercentage(option.vote_count);
                const isWinner = winner?.id === option.id && poll.total_votes > 0;

                return (
                  <div
                    key={option.id}
                    className={`space-y-2 rounded-lg border p-4 ${isWinner ? "border-primary bg-primary/5" : ""}`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex min-w-0 items-center gap-2">
                        {option.image_url && (
                          <img 
                            src={option.image_url} 
                            alt={option.option_text}
                            className="h-10 w-10 rounded-lg object-cover border flex-shrink-0"
                          />
                        )}
                        <span className="truncate font-medium text-foreground">{option.option_text}</span>
                        {isWinner && (
                          <Badge variant="default" className="text-xs">
                            <TrendingUp className="mr-1 h-3 w-3" />
                            Leading
                          </Badge>
                        )}
                      </div>

                      <div className="text-right">
                        <div className="text-lg font-bold text-primary">{percentage.toFixed(1)}%</div>
                        <div className="text-sm text-muted-foreground">{option.vote_count} votes</div>
                      </div>
                    </div>
                    <Progress value={percentage} className="h-2" />
                  </div>
                );
              })}

              {poll.total_votes === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  <Users className="mx-auto mb-2 h-12 w-12 opacity-50" />
                  <p>No votes yet. Be the first to vote!</p>
                  <Button onClick={() => navigate(`/polls/${pollId}/vote`)} className="mt-4">
                    Cast Your Vote
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <PieChartIcon className="h-5 w-5" />
                Results Visualization
              </CardTitle>
              <CardDescription>Percentage breakdown</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[320px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={110}
                      label={(entry: any) => {
                        const pct = poll.total_votes > 0 ? (entry.value / poll.total_votes) * 100 : 0;
                        return `${entry.name}: ${pct.toFixed(1)}%`;
                      }}
                    >
                      {pieData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={pieColors[index % pieColors.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Horizontal Bar Chart */}
        {poll.total_votes > 0 && (
          <Card className="mt-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Vote Breakdown (Bar Chart)
              </CardTitle>
              <CardDescription>Votes per option — sorted by highest</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={Math.max(260, barData.length * 52)}>
                <BarChart
                  data={barData}
                  layout="horizontal"
                  margin={{ left: 16, right: 40, top: 8, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                  <XAxis
                    type="number"
                    stroke="hsl(var(--muted-foreground))"
                    tickFormatter={(v) => `${v}`}
                    fontSize={12}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    stroke="hsl(var(--muted-foreground))"
                    width={160}
                    fontSize={12}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--popover))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                      fontSize: "13px",
                    }}
                    formatter={(value: number, _: any, props: any) => [
                      `${value} votes (${props.payload.percentage.toFixed(1)}%)`,
                      "Votes",
                    ]}
                  />
                  <Bar dataKey="votes" radius={[0, 8, 8, 0]} maxBarSize={36}>
                    {barData.map((_, index) => (
                      <Cell key={`bar-${index}`} fill={pieColors[index % pieColors.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {demographicsHasData && demographics && (
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>Demographic Insights</CardTitle>
              <CardDescription>Breakdown of voters for this poll</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-3">
                  <div className="text-sm font-semibold text-foreground">Age Group</div>
                  <div className="space-y-2">
                    {getSortedEntries(demographics.age).map(([key, value]) => (
                      <div key={key} className="flex items-center justify-between">
                        <div className="text-sm text-muted-foreground">{key}</div>
                        <Badge variant="secondary">{value}</Badge>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="text-sm font-semibold text-foreground">Gender</div>
                  <div className="space-y-2">
                    {getSortedEntries(demographics.gender).map(([key, value]) => (
                      <div key={key} className="flex items-center justify-between">
                        <div className="text-sm text-muted-foreground">{key}</div>
                        <Badge variant="secondary">{value}</Badge>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="text-sm font-semibold text-foreground">Province</div>
                  <div className="space-y-2">
                    {getSortedEntries(demographics.location).map(([key, value]) => (
                      <div key={key} className="flex items-center justify-between">
                        <div className="text-sm text-muted-foreground">{key}</div>
                        <Badge variant="secondary">{value}</Badge>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="text-sm font-semibold text-foreground">Occupation</div>
                  <div className="space-y-2">
                    {getSortedEntries(demographics.profession).map(([key, value]) => (
                      <div key={key} className="flex items-center justify-between">
                        <div className="text-sm text-muted-foreground">{key}</div>
                        <Badge variant="secondary">{value}</Badge>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default PollResults;
