import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { TrendingUp, Users, Vote, Calendar } from "lucide-react";
import { PollSummaryTable } from "@/components/PollSummaryTable";
import { AllPollsOverview } from "@/components/AllPollsOverview";

const COLORS = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))'];

interface PollStats {
  poll: {
    id: string;
    title: string;
    status: string;
    total_votes: number;
  };
  options: {
    name: string;
    votes: number;
    percentage: string | number;
  }[];
  totalVotes: number;
}

interface Demographics {
  ageData: { name: string; value: number }[];
  locationData: { name: string; value: number }[];
}

const PollStatistics = () => {
  const [polls, setPolls] = useState<{ id: string; title: string; status: string }[]>([]);
  const [selectedPollId, setSelectedPollId] = useState<string>("");
  const [pollStats, setPollStats] = useState<PollStats | null>(null);
  const [demographics, setDemographics] = useState<Demographics>({
    ageData: [],
    locationData: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPolls();
  }, []);

  useEffect(() => {
    if (selectedPollId) {
      fetchPollStatistics(selectedPollId);
      fetchDemographics(selectedPollId);
    }
  }, [selectedPollId]);

  const fetchPolls = async () => {
    try {
      const { data, error } = await supabase
        .from("polls")
        .select("id, title, status")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setPolls(data || []);
      if (data && data.length > 0) {
        setSelectedPollId(data[0].id);
      }
    } catch (error) {
      console.error("Error fetching polls:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPollStatistics = async (pollId: string) => {
    try {
      const { data: poll, error: pollError } = await supabase
        .from("polls")
        .select("id, title, status, total_votes")
        .eq("id", pollId)
        .single();

      if (pollError) throw pollError;

      const { data: options, error: optionsError } = await supabase
        .from("poll_options")
        .select("*")
        .eq("poll_id", pollId);

      if (optionsError) throw optionsError;

      const totalVotes = poll.total_votes || 0;
      const optionsWithPercentage = options?.map(option => ({
        name: option.option_text,
        votes: option.vote_count || 0,
        percentage: totalVotes > 0 ? ((option.vote_count || 0) / totalVotes * 100).toFixed(1) : 0
      })) || [];

      setPollStats({
        poll,
        options: optionsWithPercentage,
        totalVotes
      });
    } catch (error) {
      console.error("Error fetching poll statistics:", error);
    }
  };

  const fetchDemographics = async (pollId: string) => {
    try {
      // Fetch votes with their IDs for this poll
      const { data: votes, error: votesError } = await supabase
        .from("votes")
        .select("id")
        .eq("poll_id", pollId);

      if (votesError) throw votesError;

      if (!votes || votes.length === 0) {
        setDemographics({ ageData: [], locationData: [] });
        return;
      }

      const voteIds = votes.map(v => v.id);

      // Fetch vote_demographics for these votes
      const { data: voteDemographics, error: demographicsError } = await (supabase as any)
        .from("vote_demographics")
        .select("age_range, location")
        .in("vote_id", voteIds);

      if (demographicsError) throw demographicsError;

      // Process demographics
      const ageMap = new Map<string, number>();
      const locationMap = new Map<string, number>();

      (voteDemographics || []).forEach((demo: any) => {
        if (demo.age_range) {
          ageMap.set(demo.age_range, (ageMap.get(demo.age_range) || 0) + 1);
        }
        if (demo.location) {
          locationMap.set(demo.location, (locationMap.get(demo.location) || 0) + 1);
        }
      });

      setDemographics({
        ageData: Array.from(ageMap, ([name, value]) => ({ name, value })),
        locationData: Array.from(locationMap, ([name, value]) => ({ name, value }))
          .sort((a, b) => b.value - a.value) // Sort by count descending
      });
    } catch (error) {
      console.error("Error fetching demographics:", error);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="mt-2 text-muted-foreground">Loading statistics...</p>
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
              <TrendingUp className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-foreground">Poll Statistics</h1>
              <p className="text-muted-foreground">Detailed analytics and reports</p>
            </div>
          </div>
        </div>

        {/* Poll Selection */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Select Poll</CardTitle>
            <CardDescription>Choose a poll to view detailed statistics</CardDescription>
          </CardHeader>
          <CardContent>
            <Select value={selectedPollId} onValueChange={setSelectedPollId}>
              <SelectTrigger>
                <SelectValue placeholder="Select a poll" />
              </SelectTrigger>
              <SelectContent>
                {polls.map(poll => (
                  <SelectItem key={poll.id} value={poll.id}>
                    {poll.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        {/* Overview Stats for Selected Poll */}
        {pollStats && (
          <div className="grid gap-6 mb-8 md:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Votes</CardTitle>
                <Vote className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-foreground">{pollStats.totalVotes}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Status</CardTitle>
                <Calendar className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-foreground capitalize">{pollStats.poll.status}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Options</CardTitle>
                <Users className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-foreground">{pollStats.options.length}</div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Poll Summary Table */}
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-foreground mb-4">All Polls Overview</h2>
          <PollSummaryTable onPollSelect={setSelectedPollId} />
        </div>

        {pollStats && (
          <>
            {/* Vote Distribution */}
            <div className="grid gap-6 mb-8 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Vote Distribution (Bar Chart)</CardTitle>
                  <CardDescription>Votes per option</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={pollStats.options}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" />
                      <YAxis stroke="hsl(var(--muted-foreground))" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'hsl(var(--popover))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px'
                        }}
                      />
                      <Bar dataKey="votes" radius={[8, 8, 0, 0]}>
                        {pollStats.options.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Vote Distribution (Pie Chart)</CardTitle>
                  <CardDescription>Percentage breakdown</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={pollStats.options}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={entry => `${entry.name}: ${entry.percentage}%`}
                        outerRadius={80}
                        fill="hsl(var(--primary))"
                        dataKey="votes"
                      >
                        {pollStats.options.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            {/* Demographics */}
            {(demographics.ageData.length > 0 || demographics.locationData.length > 0) && (
              <div className="grid gap-6 mb-8 md:grid-cols-2">
                {demographics.ageData.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Age Distribution</CardTitle>
                      <CardDescription>Voter age breakdown</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                          <Pie
                            data={demographics.ageData}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            label={entry => `${entry.name}: ${entry.value}`}
                            outerRadius={80}
                            fill="hsl(var(--primary))"
                            dataKey="value"
                          >
                            {demographics.ageData.map((_, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                )}

                {demographics.locationData.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Province Distribution</CardTitle>
                      <CardDescription>Voter province breakdown</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={Math.max(300, demographics.locationData.length * 40)}>
                        <BarChart data={demographics.locationData} layout="horizontal" margin={{ left: 120, right: 20 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis type="number" stroke="hsl(var(--muted-foreground))" />
                          <YAxis type="category" dataKey="name" stroke="hsl(var(--muted-foreground))" width={110} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: 'hsl(var(--popover))',
                              border: '1px solid hsl(var(--border))',
                              borderRadius: '8px'
                            }}
                          />
                          <Bar dataKey="value" radius={[0, 8, 8, 0]}>
                            {demographics.locationData.map((_, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </>
        )}

        {/* All Polls Overview with Demographics */}
        <div className="mt-12">
          <AllPollsOverview />
        </div>
      </div>
    </div>
  );
};

export default PollStatistics;
