import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

interface DemographicStats {
  ageRanges: Record<string, number>;
  locations: Record<string, number>;
  totalVotes: number;
}

interface OptionWithStats {
  id: string;
  optionText: string;
  voteCount: number;
  demographics: DemographicStats;
}

interface PollOverview {
  id: string;
  title: string;
  status: string;
  category: string;
  createdAt: string;
  startDate: string | null;
  endDate: string | null;
  totalVotes: number;
  options: OptionWithStats[];
}

const COLORS = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))'];

export function AllPollsOverview() {
  const [polls, setPolls] = useState<PollOverview[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAllPollsWithDemographics();
  }, []);

  const fetchAllPollsWithDemographics = async () => {
    try {
      // Fetch all polls
      const { data: pollsData, error: pollsError } = await supabase
        .from("polls")
        .select("*")
        .order("created_at", { ascending: false });

      if (pollsError) throw pollsError;

      const pollsWithOptions = await Promise.all(
        (pollsData || []).map(async (poll) => {
          // Fetch options for this poll
          const { data: options } = await supabase
            .from("poll_options")
            .select("*")
            .eq("poll_id", poll.id)
            .order("vote_count", { ascending: false });

          // Fetch votes for this poll with user profiles for demographics
          const { data: votes } = await supabase
            .from("votes")
            .select("id, user_id")
            .eq("poll_id", poll.id);

          // Get unique user IDs from votes
          const userIds = [...new Set((votes || []).map(v => v.user_id))];
          
          // Fetch profiles for these users (for demographics)
          let profilesMap: Record<string, { age_range: string | null; location: string | null }> = {};
          if (userIds.length > 0) {
            const { data: profiles } = await supabase
              .from("profiles")
              .select("id, age_range, location")
              .in("id", userIds);
            
            (profiles || []).forEach(p => {
              profilesMap[p.id] = { age_range: p.age_range, location: p.location };
            });
          }

          // Get vote answers to map votes to options
          const voteIds = (votes || []).map(v => v.id);
          let voteToUserMap: Record<string, string> = {};
          (votes || []).forEach(v => {
            voteToUserMap[v.id] = v.user_id;
          });

          let voteAnswers: { vote_id: string; option_id: string }[] = [];
          if (voteIds.length > 0) {
            const { data } = await supabase
              .from("vote_answers")
              .select("vote_id, option_id")
              .in("vote_id", voteIds);
            voteAnswers = data || [];
          }

          // Build options with demographics
          const optionsWithStats = (options || []).map((option) => {
            const optionVoteAnswers = voteAnswers.filter(va => va.option_id === option.id);
            const demographics: DemographicStats = {
              ageRanges: {},
              locations: {},
              totalVotes: option.vote_count || 0
            };

            optionVoteAnswers.forEach(va => {
              const userId = voteToUserMap[va.vote_id];
              const profile = profilesMap[userId];
              if (profile) {
                if (profile.age_range) {
                  demographics.ageRanges[profile.age_range] = (demographics.ageRanges[profile.age_range] || 0) + 1;
                }
                if (profile.location) {
                  demographics.locations[profile.location] = (demographics.locations[profile.location] || 0) + 1;
                }
              }
            });

            return {
              id: option.id,
              optionText: option.option_text,
              voteCount: option.vote_count || 0,
              demographics
            };
          });

          return {
            id: poll.id,
            title: poll.title,
            status: poll.status,
            category: poll.category,
            createdAt: poll.created_at || '',
            startDate: poll.start_date,
            endDate: poll.end_date,
            totalVotes: poll.total_votes || 0,
            options: optionsWithStats
          };
        })
      );

      setPolls(pollsWithOptions);
    } catch (error) {
      console.error("Error fetching polls with demographics:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto" />
          <p className="mt-2 text-muted-foreground">Loading polls overview...</p>
        </div>
      </div>
    );
  }

  if (polls.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">No polls found.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {polls.map((poll, index) => {
        // Prepare data for charts
        const optionVotesData = poll.options.map(opt => ({
          name: opt.optionText.length > 20 ? opt.optionText.substring(0, 20) + '...' : opt.optionText,
          votes: opt.voteCount
        }));

        // Aggregate all demographics across all options
        const allAgeData: Record<string, number> = {};
        const allLocationData: Record<string, number> = {};
        
        poll.options.forEach(option => {
          Object.entries(option.demographics.ageRanges).forEach(([key, value]) => {
            allAgeData[key] = (allAgeData[key] || 0) + value;
          });
          Object.entries(option.demographics.locations).forEach(([key, value]) => {
            allLocationData[key] = (allLocationData[key] || 0) + value;
          });
        });

        const ageChartData = Object.entries(allAgeData).map(([name, value]) => ({ name, value }));
        const locationChartData = Object.entries(allLocationData).map(([name, value]) => ({ name, value }));

        return (
          <motion.div
            key={poll.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="space-y-6"
          >
            {/* Poll Header */}
            <Card className="border-border/50">
              <CardHeader>
                <CardTitle>{poll.title}</CardTitle>
                <CardDescription>
                  Total Votes: {poll.totalVotes} | Status: {poll.status} | Category: {poll.category}
                </CardDescription>
                <div className="text-sm text-muted-foreground space-y-1">
                  <div>Start: {poll.startDate ? new Date(poll.startDate).toLocaleString() : 'Not set'}</div>
                  <div>End: {poll.endDate ? new Date(poll.endDate).toLocaleString() : 'No deadline'}</div>
                </div>
              </CardHeader>
            </Card>

            {/* Options & Votes */}
            <Card>
              <CardHeader>
                <CardTitle>Options & Votes</CardTitle>
                <CardDescription>Vote count by option</CardDescription>
              </CardHeader>
              <CardContent className="flex justify-center">
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={optionVotesData}>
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
                      {optionVotesData.map((_, idx) => (
                        <Cell key={`cell-${idx}`} fill={COLORS[idx % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Location Distribution */}
            {locationChartData.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Location Distribution</CardTitle>
                  <CardDescription>Votes by location</CardDescription>
                </CardHeader>
                <CardContent className="flex justify-center">
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={locationChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" angle={-45} textAnchor="end" height={100} />
                      <YAxis stroke="hsl(var(--muted-foreground))" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'hsl(var(--popover))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px'
                        }}
                      />
                      <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                        {locationChartData.map((_, idx) => (
                          <Cell key={`cell-${idx}`} fill={COLORS[idx % COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}

            {/* Age Distribution */}
            {ageChartData.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Age Distribution</CardTitle>
                  <CardDescription>Overall age range breakdown</CardDescription>
                </CardHeader>
                <CardContent className="flex justify-center">
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={ageChartData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={entry => `${entry.name}: ${entry.value}`}
                        outerRadius={100}
                        fill="hsl(var(--primary))"
                        dataKey="value"
                      >
                        {ageChartData.map((_, idx) => (
                          <Cell key={`cell-${idx}`} fill={COLORS[idx % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'hsl(var(--popover))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px'
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}
