import { useState, useEffect } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { ChevronDown, ChevronUp } from "lucide-react";

interface OptionSummary {
  id: string;
  option_text: string;
  vote_count: number;
  percentage: number;
}

interface PollSummary {
  id: string;
  title: string;
  total_votes: number;
  optionsCount: number;
  leadingOption: string;
  leadingPercentage: number;
  leadingVotes: number;
  options: OptionSummary[];
}

interface PollSummaryTableProps {
  onPollSelect?: (pollId: string) => void;
  className?: string;
}

export function PollSummaryTable({ onPollSelect, className = "" }: PollSummaryTableProps) {
  const [polls, setPolls] = useState<PollSummary[]>([]);
  const [selectedPoll, setSelectedPoll] = useState<string | null>(null);
  const [expandedPoll, setExpandedPoll] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPollsSummary();
  }, []);

  const fetchPollsSummary = async () => {
    try {
      const { data: pollsData, error: pollsError } = await supabase
        .from("polls")
        .select("*")
        .order("created_at", { ascending: false });

      if (pollsError) throw pollsError;

      const summaries = await Promise.all(
        (pollsData || []).map(async (poll) => {
          const { data: options } = await supabase
            .from("poll_options")
            .select("*")
            .eq("poll_id", poll.id)
            .order("vote_count", { ascending: false });

          const leadingOption = options?.[0];
          const leadingPercentage = poll.total_votes > 0 
            ? ((leadingOption?.vote_count || 0) / poll.total_votes) * 100 
            : 0;

          const optionsSummary: OptionSummary[] = (options || []).map(opt => ({
            id: opt.id,
            option_text: opt.option_text,
            vote_count: opt.vote_count,
            percentage: poll.total_votes > 0 ? (opt.vote_count / poll.total_votes) * 100 : 0,
          }));

          return {
            id: poll.id,
            title: poll.title,
            total_votes: poll.total_votes,
            optionsCount: options?.length || 0,
            leadingOption: leadingOption?.option_text || "N/A",
            leadingPercentage,
            leadingVotes: leadingOption?.vote_count || 0,
            options: optionsSummary,
          };
        })
      );

      setPolls(summaries);
    } catch (error) {
      console.error("Error fetching polls summary:", error);
    } finally {
      setLoading(false);
    }
  };

  const handlePollSelect = (pollId: string) => {
    setSelectedPoll(pollId);
    if (onPollSelect) {
      onPollSelect(pollId);
    }
  };

  const toggleExpand = (e: React.MouseEvent, pollId: string) => {
    e.stopPropagation();
    setExpandedPoll(expandedPoll === pollId ? null : pollId);
  };

  const formatPercentage = (value: number) => {
    return `${value.toFixed(1)}%`;
  };

  const containerVariants = {
    visible: {
      transition: {
        staggerChildren: 0.04,
        delayChildren: 0.1,
      },
    },
  };

  const rowVariants = {
    hidden: {
      opacity: 0,
      y: 20,
      scale: 0.98,
      filter: "blur(4px)",
    },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      filter: "blur(0px)",
      transition: {
        type: "spring" as const,
        stiffness: 400,
        damping: 25,
        mass: 0.7,
      },
    },
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto" />
          <p className="mt-2 text-muted-foreground">Loading polls...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`w-full max-w-7xl mx-auto ${className}`}>
      <div className="bg-background border border-border/50 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <div className="min-w-[600px]">
            {/* Table Headers */}
            <div
              className="px-8 py-3 text-xs font-medium text-muted-foreground/70 uppercase tracking-wide bg-muted/15 border-b border-border/20 text-left"
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 80px 200px 120px 100px",
                columnGap: "12px",
              }}
            >
              <div>Poll</div>
              <div>Options</div>
              <div>Leading Option</div>
              <div>Leading %</div>
              <div>Total Votes</div>
            </div>

            {/* Table Rows */}
            <motion.div variants={containerVariants} initial="hidden" animate="visible">
              {polls.map((poll, index) => (
                <motion.div key={poll.id} variants={rowVariants}>
                  <div
                    className={`px-8 py-4 cursor-pointer group relative transition-all duration-200 ${
                      selectedPoll === poll.id
                        ? "bg-muted/50"
                        : "hover:bg-muted/30"
                    } ${index < polls.length - 1 ? "border-b border-border/20" : ""}`}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 80px 200px 120px 100px",
                      columnGap: "12px",
                      alignItems: "center",
                    }}
                    onClick={() => handlePollSelect(poll.id)}
                  >
                    {/* Poll Title */}
                    <div className="flex items-center gap-2 min-w-0">
                      <button
                        onClick={(e) => toggleExpand(e, poll.id)}
                        className="p-1 hover:bg-muted rounded transition-colors"
                      >
                        {expandedPoll === poll.id ? (
                          <ChevronUp className="h-4 w-4 text-muted-foreground" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-muted-foreground" />
                        )}
                      </button>
                      <div className="font-medium text-foreground/90 truncate">{poll.title}</div>
                    </div>

                    {/* Options Count */}
                    <div className="flex items-center">
                      <span className="font-semibold text-foreground/90">{poll.optionsCount}</span>
                    </div>

                    {/* Leading Option */}
                    <div className="flex items-center min-w-0">
                      <span className="font-medium text-foreground/90 truncate">{poll.leadingOption}</span>
                    </div>

                    {/* Leading Percentage */}
                    <div className="flex items-center">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-primary">{formatPercentage(poll.leadingPercentage)}</span>
                        <span className="text-xs text-muted-foreground">({poll.leadingVotes})</span>
                      </div>
                    </div>

                    {/* Total Votes */}
                    <div className="flex items-center">
                      <span className="font-semibold text-foreground/90">{poll.total_votes.toLocaleString()}</span>
                    </div>
                  </div>

                  {/* Expanded Options Summary */}
                  {expandedPoll === poll.id && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="px-8 py-4 bg-muted/20 border-b border-border/20"
                    >
                      <div className="pl-8 space-y-2">
                        <div className="text-xs font-medium text-muted-foreground uppercase mb-3">Option Breakdown</div>
                        {poll.options.map((option) => (
                          <div key={option.id} className="flex items-center gap-4">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-3">
                                <span className="text-sm font-medium text-foreground/90 truncate">{option.option_text}</span>
                              </div>
                              <div className="mt-1 h-2 bg-muted rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-primary rounded-full transition-all duration-300"
                                  style={{ width: `${option.percentage}%` }}
                                />
                              </div>
                            </div>
                            <div className="flex items-center gap-3 flex-shrink-0">
                              <span className="text-sm font-semibold text-primary">{formatPercentage(option.percentage)}</span>
                              <span className="text-sm text-muted-foreground">({option.vote_count} votes)</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </motion.div>
              ))}
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
