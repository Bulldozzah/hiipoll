import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Shield, Vote } from "lucide-react";
import { toast } from "sonner";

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
  poll_type: string;
  max_selections: number;
  status: string;
  collect_demographics?: boolean;
  required_demographics?: boolean;
  demographics_visibility?: string;
}

const VotePoll = () => {
  const { pollId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [poll, setPoll] = useState<Poll | null>(null);
  const [options, setOptions] = useState<PollOption[]>([]);
  const [selectedOption, setSelectedOption] = useState("");
  const [selectedOptions, setSelectedOptions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [demographics, setDemographics] = useState({
    ageRange: "",
    gender: "",
    profession: "",
    educationLevel: "",
    location: "",
  });
  const [professionCategories, setProfessionCategories] = useState<string[]>([]);
  const [educationLevels, setEducationLevels] = useState<string[]>([]);
  const [provinces, setProvinces] = useState<string[]>([]);

  useEffect(() => {
    if (pollId) {
      fetchPollData();
      checkIfAlreadyVoted();
    }
  }, [pollId]);

  useEffect(() => {
    const fetchDemographicLookups = async () => {
      if (!poll?.collect_demographics && !poll?.required_demographics) return;

      try {
        const { data: profData, error: profError } = await (supabase as any)
          .from("profession_categories")
          .select("name")
          .order("sort_order", { ascending: true });

        if (profError) throw profError;
        setProfessionCategories((profData || []).map((r: any) => r.name).filter(Boolean));

        const { data: eduData, error: eduError } = await (supabase as any)
          .from("education_levels")
          .select("name")
          .order("sort_order", { ascending: true });

        if (eduError) throw eduError;
        setEducationLevels((eduData || []).map((r: any) => r.name).filter(Boolean));

        const { data: provData, error: provError } = await (supabase as any)
          .from("provinces")
          .select("name")
          .order("sort_order", { ascending: true });

        if (provError) throw provError;
        setProvinces((provData || []).map((r: any) => r.name).filter(Boolean));
      } catch (error) {
        console.error("Error fetching demographic lookup lists:", error);
      }
    };

    fetchDemographicLookups();
  }, [poll?.collect_demographics, poll?.required_demographics]);

  const fetchPollData = async () => {
    try {
      const { data: pollData, error: pollError } = await (supabase as any)
        .from("polls")
        .select("id, title, description, category, poll_type, max_selections, status, collect_demographics, required_demographics, demographics_visibility")
        .eq("id", pollId)
        .eq("status", "active")
        .single();

      if (pollError) throw pollError;
      setPoll(pollData);

      const { data: optionsData, error: optionsError } = await supabase
        .from("poll_options")
        .select("*")
        .eq("poll_id", pollId)
        .order("created_at", { ascending: true });

      if (optionsError) throw optionsError;
      setOptions(optionsData || []);
    } catch (error) {
      console.error("Error fetching poll:", error);
      toast.error("Failed to load poll");
      navigate("/polls");
    } finally {
      setLoading(false);
    }
  };

  const checkIfAlreadyVoted = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from("votes")
        .select("id")
        .eq("poll_id", pollId)
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) throw error;
      if (data) {
        toast.info("You've already voted on this poll");
        navigate(`/polls/${pollId}/results`);
      }
    } catch (error) {
      console.error("Error checking vote status:", error);
    }
  };

  const handleMultipleSelect = (optionId: string, checked: boolean) => {
    if (checked) {
      if (poll?.max_selections && selectedOptions.length >= poll.max_selections) {
        toast.error(`You can only select up to ${poll.max_selections} options`);
        return;
      }
      setSelectedOptions([...selectedOptions, optionId]);
    } else {
      setSelectedOptions(selectedOptions.filter(id => id !== optionId));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user) {
      toast.error("Please sign in to vote");
      return;
    }

    const demographicsRequired = !!poll?.required_demographics;
    if (demographicsRequired) {
      if (!demographics.ageRange || !demographics.gender || !demographics.profession || !demographics.educationLevel || !demographics.location) {
        toast.error("Please complete demographics before voting");
        return;
      }
    }

    const isMultipleChoice = poll?.poll_type === "multiple_choice";
    const selections = isMultipleChoice ? selectedOptions : [selectedOption];

    if (selections.length === 0 || (selections.length === 1 && !selections[0])) {
      toast.error("Please select an option");
      return;
    }

    setSubmitting(true);

    try {
      // Create vote record
      const { data: voteData, error: voteError } = await supabase
        .from("votes")
        .insert({
          poll_id: pollId!,
          user_id: user.id,
        })
        .select()
        .single();

      if (voteError) throw voteError;

      // Create vote answers for each selected option
      const voteAnswers = selections.map(optionId => ({
        vote_id: voteData.id,
        option_id: optionId,
      }));

      const { error: answersError } = await supabase
        .from("vote_answers")
        .insert(voteAnswers);

      if (answersError) throw answersError;

      const demographicsRequired = !!poll?.required_demographics;
      if (demographicsRequired) {
        const { error: demographicsError } = await (supabase as any)
          .from("vote_demographics")
          .insert({
            vote_id: voteData.id,
            age_range: demographics.ageRange,
            gender: demographics.gender,
            profession: demographics.profession,
            education_level: demographics.educationLevel,
            location: demographics.location,
          });

        if (demographicsError) throw demographicsError;
      }

      toast.success("Vote cast successfully!");
      navigate(`/polls/${pollId}/results`);
    } catch (error: any) {
      console.error("Error submitting vote:", error);
      toast.error(error.message || "Failed to submit vote");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto" />
          <p className="mt-2 text-muted-foreground">Loading poll...</p>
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
            <Button onClick={() => navigate("/polls")} className="mt-4">
              Back to Polls
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isMultipleChoice = poll.poll_type === "multiple_choice";
  const demographicsRequired = !!poll.required_demographics;

  return (
    <div className="min-h-screen bg-background py-8 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6">
          <Button variant="ghost" onClick={() => navigate("/polls")}>
            ← Back to Polls
          </Button>
        </div>

        <Card className="shadow-lg">
          <CardHeader>
            <div className="flex items-center gap-2 mb-4">
              <Badge variant="secondary">{poll.category}</Badge>
              <div className="inline-flex items-center gap-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-1">
                <Shield className="h-3 w-3 text-primary" />
                <span className="text-xs font-medium text-primary">Verified Poll</span>
              </div>
            </div>
            <CardTitle className="text-2xl">{poll.title}</CardTitle>
            {poll.description && (
              <CardDescription className="text-base mt-2">
                {poll.description}
              </CardDescription>
            )}
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Poll Options */}
              <div className="space-y-4">
                <Label className="text-base font-semibold flex items-center gap-2">
                  <Vote className="h-5 w-5" />
                  {isMultipleChoice 
                    ? `Select up to ${poll.max_selections} option(s)` 
                    : "Select Your Choice"}
                </Label>
                
                {isMultipleChoice ? (
                  <div className="space-y-3">
                    {options.map((option) => (
                      <div 
                        key={option.id} 
                        className="flex items-center space-x-3 rounded-lg border p-4 hover:bg-accent transition-colors"
                      >
                        <Checkbox
                          id={option.id}
                          checked={selectedOptions.includes(option.id)}
                          onCheckedChange={(checked) => handleMultipleSelect(option.id, checked as boolean)}
                        />
                        {option.image_url && (
                          <img 
                            src={option.image_url} 
                            alt={option.option_text}
                            className="h-12 w-12 rounded-lg object-cover border"
                          />
                        )}
                        <Label htmlFor={option.id} className="flex-1 cursor-pointer font-normal">
                          {option.option_text}
                        </Label>
                      </div>
                    ))}
                  </div>
                ) : (
                  <RadioGroup value={selectedOption} onValueChange={setSelectedOption}>
                    {options.map((option) => (
                      <div key={option.id} className="flex items-center space-x-3 rounded-lg border p-4 hover:bg-accent transition-colors">
                        <RadioGroupItem value={option.id} id={option.id} />
                        {option.image_url && (
                          <img 
                            src={option.image_url} 
                            alt={option.option_text}
                            className="h-12 w-12 rounded-lg object-cover border"
                          />
                        )}
                        <Label htmlFor={option.id} className="flex-1 cursor-pointer font-normal">
                          {option.option_text}
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                )}
              </div>

              {demographicsRequired && (
                <div className="space-y-4">
                  <Label className="text-base font-semibold">Demographics *</Label>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="ageRange">Age Range</Label>
                      <Select value={demographics.ageRange} onValueChange={(value) => setDemographics((prev) => ({ ...prev, ageRange: value }))}>
                        <SelectTrigger id="ageRange">
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="18-26">18-26</SelectItem>
                          <SelectItem value="27-35">27-35</SelectItem>
                          <SelectItem value="36-45">36-45</SelectItem>
                          <SelectItem value="46-55">46-55</SelectItem>
                          <SelectItem value="56-65">56-65</SelectItem>
                          <SelectItem value="65+">65+</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="gender">Gender</Label>
                      <Select value={demographics.gender} onValueChange={(value) => setDemographics((prev) => ({ ...prev, gender: value }))}>
                        <SelectTrigger id="gender">
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="male">Male</SelectItem>
                          <SelectItem value="female">Female</SelectItem>
                          <SelectItem value="non_binary">Non-binary</SelectItem>
                          <SelectItem value="prefer_not_to_say">Prefer not to say</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="profession">Profession</Label>
                      <Select
                        value={demographics.profession}
                        onValueChange={(value) => setDemographics((prev) => ({ ...prev, profession: value }))}
                      >
                        <SelectTrigger id="profession">
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent>
                          {professionCategories.map((name) => (
                            <SelectItem key={name} value={name}>
                              {name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="educationLevel">Education Level</Label>
                      <Select
                        value={demographics.educationLevel}
                        onValueChange={(value) => setDemographics((prev) => ({ ...prev, educationLevel: value }))}
                      >
                        <SelectTrigger id="educationLevel">
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent>
                          {educationLevels.map((name) => (
                            <SelectItem key={name} value={name}>
                              {name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="location">Province</Label>
                    <Select
                      value={demographics.location}
                      onValueChange={(value) => setDemographics((prev) => ({ ...prev, location: value }))}
                    >
                      <SelectTrigger id="location">
                        <SelectValue placeholder="Select province" />
                      </SelectTrigger>
                      <SelectContent>
                        {provinces.map((name) => (
                          <SelectItem key={name} value={name}>
                            {name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}

              <Button type="submit" size="lg" className="w-full" disabled={submitting}>
                {submitting ? "Submitting..." : "Cast Your Vote"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default VotePoll;
