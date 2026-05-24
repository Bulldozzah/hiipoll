import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Shield, Vote, Calendar, Users, Search, CheckCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { format } from "date-fns";

interface Poll {
  id: string;
  title: string;
  description: string | null;
  category: string;
  status: string;
  total_votes: number;
  start_date: string | null;
  end_date: string | null;
  allow_participation?: boolean;
}

const PublicPolls = () => {
  const [polls, setPolls] = useState<Poll[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [votedPolls, setVotedPolls] = useState<Set<string>>(new Set());
  const { user } = useAuth();

  useEffect(() => {
    fetchPolls();
    if (user) {
      fetchVotedPolls();
    }
  }, [user]);

  const fetchPolls = async () => {
    try {
      const { data, error } = await (supabase as any)
        .from("polls")
        .select("id, title, description, category, status, total_votes, start_date, end_date, allow_participation")
        .eq("status", "active")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setPolls(data || []);
    } catch (error) {
      console.error("Error fetching polls:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchVotedPolls = async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from("votes")
        .select("poll_id")
        .eq("user_id", user.id);

      if (error) throw error;
      setVotedPolls(new Set(data?.map(v => v.poll_id) || []));
    } catch (error) {
      console.error("Error fetching voted polls:", error);
    }
  };

  const filteredPolls = polls.filter(poll => {
    const matchesSearch = poll.title.toLowerCase().includes(search.toLowerCase()) ||
                         poll.description?.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = categoryFilter === "all" || poll.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      politics: "bg-blue-100 text-blue-800",
      entertainment: "bg-purple-100 text-purple-800",
      sports: "bg-green-100 text-green-800",
      technology: "bg-yellow-100 text-yellow-800",
      lifestyle: "bg-pink-100 text-pink-800",
      other: "bg-gray-100 text-gray-800",
    };
    return colors[category] || "bg-gray-100 text-gray-800";
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="mt-2 text-muted-foreground">Loading polls...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-8 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
              <Vote className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-foreground">Active Polls</h1>
              <p className="text-muted-foreground">Verified secure polling for all</p>
            </div>
          </div>

          {/* Trust Badge */}
          <div className="inline-flex items-center gap-2 rounded-lg border border-primary/20 bg-primary/5 px-4 py-2">
            <Shield className="h-4 w-4 text-primary" />
            <span className="text-sm font-medium text-primary">Verified • Secure • One Vote Per Person</span>
          </div>
        </div>

        {/* Filters */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search polls..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-full sm:w-[200px]">
              <SelectValue placeholder="Filter by category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              <SelectItem value="politics">Politics</SelectItem>
              <SelectItem value="entertainment">Entertainment</SelectItem>
              <SelectItem value="sports">Sports</SelectItem>
              <SelectItem value="technology">Technology</SelectItem>
              <SelectItem value="lifestyle">Lifestyle</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Polls Grid */}
        {filteredPolls.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent>
              <Vote className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No polls found</h3>
              <p className="text-muted-foreground">Try adjusting your search or filters</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredPolls.map((poll) => (
              <Card key={poll.id} className="shadow-md hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <Badge className={getCategoryColor(poll.category)}>
                      {poll.category.replace("_", " ")}
                    </Badge>
                    {votedPolls.has(poll.id) && (
                      <Badge variant="outline" className="border-primary text-primary">
                        <CheckCircle className="mr-1 h-3 w-3" />
                        Voted
                      </Badge>
                    )}
                  </div>
                  <CardTitle className="text-xl">{poll.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="mb-4 line-clamp-2">
                    {poll.description}
                  </CardDescription>
                  
                  <div className="space-y-2 text-sm text-muted-foreground mb-4">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      <span>{poll.total_votes} votes</span>
                    </div>
                    {poll.start_date && (
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        <span>Opens {format(new Date(poll.start_date), "MMM d, yyyy 'at' h:mm a")}</span>
                      </div>
                    )}
                    {poll.end_date && (
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        <span>Closes {format(new Date(poll.end_date), "MMM d, yyyy 'at' h:mm a")}</span>
                      </div>
                    )}
                  </div>

                  <Button 
                    asChild 
                    className="w-full"
                    disabled={poll.allow_participation === false}
                    variant={poll.allow_participation === false ? "secondary" : "default"}
                  >
                    <Link to={votedPolls.has(poll.id) ? `/polls/${poll.id}/results` : `/polls/${poll.id}/vote`}>
                      {poll.allow_participation === false ? "Participation Disabled" : votedPolls.has(poll.id) ? "View Results" : "Cast Your Vote"}
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default PublicPolls;
