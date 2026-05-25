import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AuroraBackground } from "@/components/ui/aurora-background";
import { Shield, CheckCircle, Lock, Users, Vote, Calendar, Clock, User } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { format } from "date-fns";
import { toast } from "sonner";

interface Poll {
  id: string;
  title: string;
  description: string | null;
  category: string;
  status: string;
  start_date: string | null;
  end_date: string | null;
  organization: string | null;
  total_votes: number;
  allow_participation?: boolean;
}

const Home = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activePolls, setActivePolls] = useState<Poll[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchActivePolls();
  }, []);

  const fetchActivePolls = async () => {
    try {
      const { data, error } = await (supabase as any)
        .from("polls")
        .select("id, title, description, category, status, start_date, end_date, organization, total_votes, allow_participation")
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .limit(6);

      if (error) throw error;
      setActivePolls(data || []);
    } catch (error) {
      console.error("Error fetching active polls:", error);
      toast.error("Failed to load active polls");
    } finally {
      setLoading(false);
    }
  };

  const handleParticipate = (pollId: string) => {
    if (!user) {
      toast.info("Please sign in to participate in polls");
      navigate("/");
      return;
    }
    navigate(`/polls/${pollId}/vote`);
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

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      politics: "bg-purple-100 text-purple-800",
      sports: "bg-blue-100 text-blue-800",
      entertainment: "bg-pink-100 text-pink-800",
      technology: "bg-green-100 text-green-800",
      education: "bg-yellow-100 text-yellow-800",
      health: "bg-red-100 text-red-800",
      business: "bg-indigo-100 text-indigo-800",
      other: "bg-gray-100 text-gray-800",
    };
    return colors[category] || "bg-gray-100 text-gray-800";
  };
  return (
    <div className="min-h-screen">
      {/* Navbar */}
      <header className="sticky top-0 z-50 w-full border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-primary shadow-glow">
              <Shield className="h-4 w-4 text-white" />
            </div>
            <span className="text-xl font-bold text-foreground">
              hii<span className="text-primary">poll</span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/auth"
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              Sign in
            </Link>
            <Button asChild size="sm" className="bg-gradient-primary text-white shadow-glow hover:opacity-90">
              <Link to="/auth">Get Started</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Aurora Hero */}
      <AuroraBackground className="h-auto py-24 px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.8, ease: "easeInOut" }}
          className="relative z-10 mx-auto max-w-7xl text-center"
        >
          <div className="mb-6 inline-flex items-center gap-2 rounded-full glass px-4 py-2">
            <Shield className="h-4 w-4 text-primary" />
            <span className="text-sm font-medium text-foreground">Modern Verified Polling</span>
          </div>

          <h1 className="mb-6 text-5xl font-bold tracking-tight text-foreground sm:text-6xl lg:text-7xl">
            Say <span className="text-gradient">hii</span> to better polls.
            <br />
            <span className="text-muted-foreground text-3xl sm:text-4xl lg:text-5xl font-medium">
              One vote. Verified. Beautiful.
            </span>
          </h1>

          <p className="mx-auto mb-10 max-w-2xl text-xl text-muted-foreground">
            hiipoll is the modern platform for governments, brands, and communities to run secure, verified polls people actually enjoy.
          </p>

          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Button asChild size="lg" className="bg-gradient-primary text-white shadow-glow hover:opacity-90">
              <Link to="/auth">Get Started</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="glass">
              <Link to="/polls">Browse Polls</Link>
            </Button>
          </div>
        </motion.div>
      </AuroraBackground>

      {/* Features Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-background">
        <div className="mx-auto max-w-7xl">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-foreground sm:text-4xl">
              Why Organizations Trust hiipoll
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              Enterprise-grade security meets user-friendly design
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
            <div className="group rounded-lg border border-border bg-card p-6 shadow-card transition-all hover:shadow-lg-custom">
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-lg bg-trust/10">
                <CheckCircle className="h-6 w-6 text-trust" />
              </div>
              <h3 className="mb-2 text-xl font-semibold text-card-foreground">OTP Verified</h3>
              <p className="text-muted-foreground">
                Every voter verified through secure one-time password authentication
              </p>
            </div>

            <div className="group rounded-lg border border-border bg-card p-6 shadow-card transition-all hover:shadow-lg-custom">
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <Lock className="h-6 w-6 text-primary" />
              </div>
              <h3 className="mb-2 text-xl font-semibold text-card-foreground">Fraud Detection</h3>
              <p className="text-muted-foreground">
                Advanced algorithms detect and prevent voting fraud in real-time
              </p>
            </div>

            <div className="group rounded-lg border border-border bg-card p-6 shadow-card transition-all hover:shadow-lg-custom">
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-lg bg-accent/10">
                <Users className="h-6 w-6 text-accent" />
              </div>
              <h3 className="mb-2 text-xl font-semibold text-card-foreground">One Vote Per Person</h3>
              <p className="text-muted-foreground">
                Guaranteed single vote per verified identity across all polls
              </p>
            </div>

            <div className="group rounded-lg border border-border bg-card p-6 shadow-card transition-all hover:shadow-lg-custom">
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-lg bg-trust/10">
                <Shield className="h-6 w-6 text-trust" />
              </div>
              <h3 className="mb-2 text-xl font-semibold text-card-foreground">Enterprise Security</h3>
              <p className="text-muted-foreground">
                Bank-level encryption and security protocols protect every vote
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Active Polls Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-background">
        <div className="mx-auto max-w-7xl">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-foreground sm:text-4xl">
              Active Polls
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              Participate in ongoing verified polls
            </p>
          </div>

          {loading ? (
            <div className="flex justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            </div>
          ) : activePolls.length === 0 ? (
            <div className="text-center py-12">
              <Vote className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
              <p className="text-xl text-muted-foreground">No active polls at the moment</p>
              <p className="text-muted-foreground mt-2">Check back later for new polls to participate in</p>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {activePolls.map((poll) => (
                <Card key={poll.id} className="transition-all hover:shadow-lg">
                  <CardHeader>
                    <div className="flex items-start justify-between gap-2">
                      <Badge className={getCategoryColor(poll.category)}>
                        {poll.category}
                      </Badge>
                      <Badge className={getStatusColor(poll.status)}>
                        {poll.status}
                      </Badge>
                    </div>
                    <CardTitle className="text-lg line-clamp-2">{poll.title}</CardTitle>
                    {poll.description && (
                      <CardDescription className="line-clamp-3">
                        {poll.description}
                      </CardDescription>
                    )}
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Calendar className="h-4 w-4" />
                        <span>Opens: {poll.start_date ? format(new Date(poll.start_date), "MMM d, yyyy 'at' h:mm a") : "Now"}</span>
                      </div>
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Clock className="h-4 w-4" />
                        <span>Closes: {poll.end_date ? format(new Date(poll.end_date), "MMM d, yyyy 'at' h:mm a") : "No deadline"}</span>
                      </div>
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Users className="h-4 w-4" />
                        <span>{poll.total_votes || 0} participants</span>
                      </div>
                      {poll.organization && (
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <User className="h-4 w-4" />
                          <span>By {poll.organization}</span>
                        </div>
                      )}
                    </div>
                    
                    <Button 
                      onClick={() => handleParticipate(poll.id)}
                      className="w-full"
                      size="lg"
                      disabled={poll.allow_participation === false}
                      variant={poll.allow_participation === false ? "secondary" : "default"}
                    >
                      <Vote className="mr-2 h-4 w-4" />
                      {poll.allow_participation === false ? "Participation Disabled" : "Participate"}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {activePolls.length > 0 && (
            <div className="text-center mt-12">
              <Button asChild variant="outline" size="lg">
                <Link to="/polls">View All Polls</Link>
              </Button>
            </div>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-gradient-hero py-16 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="mb-4 text-3xl font-bold text-white sm:text-4xl">
            Ready to Launch Your Poll?
          </h2>
          <p className="mb-8 text-lg text-white/90">
            Join leading organizations using hiipoll for trusted polling
          </p>
          <Button asChild size="lg" className="bg-white text-primary hover:bg-white/90 shadow-glow">
            <Link to="/auth">Create Account</Link>
          </Button>
        </div>
      </section>

      {/* Footer Disclaimer */}
      <footer className="bg-muted/50 py-8 px-4 sm:px-6 lg:px-8 border-t">
        <div className="mx-auto max-w-7xl">
          <div className="text-center">
            <p className="text-sm text-muted-foreground leading-relaxed max-w-4xl mx-auto">
              <strong>Disclaimer:</strong> The polls and surveys on hiipoll reflect the opinions of participants and are intended for informational and entertainment purposes only. They do not represent verified facts, official statistics, or formal voting processes. hiipoll does not follow standard public or institutional voting rules, and results should not be interpreted as authoritative or conclusive. By participating, you acknowledge that these polls are expressions of opinion and not factual determinations.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Home;