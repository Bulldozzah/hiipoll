import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { PlusCircle, X, Upload, ImageIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";

const pollSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters").max(200, "Title too long"),
  description: z.string().max(1000, "Description too long").optional(),
  startDate: z.string().min(1, "Start date is required"),
  endDate: z.string().min(1, "End date is required"),
});

const CreatePoll = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState<string>("");
  
  // Fetch current time on component mount
  useEffect(() => {
    const fetchCurrentTime = async () => {
      try {
        const response = await fetch('https://timeapi.io/api/Time/current/zone?timeZone=UTC');
        const data = await response.json();
        setCurrentTime(data.dateTime);
      } catch (error) {
        // Fallback to local time
        const now = new Date();
        setCurrentTime(now.toISOString());
      }
    };
    
    fetchCurrentTime();
  }, []);
  
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("politics");
  const [pollType, setPollType] = useState<"single_choice" | "multiple_choice" | "yes_no">("single_choice");
  const [maxSelections, setMaxSelections] = useState(1);
  const [options, setOptions] = useState<{text: string; image: File | null; imagePreview: string | null}[]>([
    { text: "", image: null, imagePreview: null },
    { text: "", image: null, imagePreview: null }
  ]);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [allowMultipleVotes, setAllowMultipleVotes] = useState(false);
  const [collectDemographics, setCollectDemographics] = useState(false);
  const [requiredDemographics, setRequiredDemographics] = useState(false);
  const [demographicsVisibility, setDemographicsVisibility] = useState<"public" | "admin_only">("admin_only");
  const [resultsVisibility, setResultsVisibility] = useState<"live" | "after_close">("after_close");

  useEffect(() => {
    if (pollType === "yes_no") {
      setOptions([
        { text: "Yes", image: null, imagePreview: null },
        { text: "No", image: null, imagePreview: null }
      ]);
      setMaxSelections(1);
      setAllowMultipleVotes(false);
      return;
    }

    setOptions((prev) => {
      if (prev.length === 2 && prev[0].text === "Yes" && prev[1].text === "No") {
        return [
          { text: "", image: null, imagePreview: null },
          { text: "", image: null, imagePreview: null }
        ];
      }
      return prev;
    });

    if (pollType === "single_choice") {
      setMaxSelections(1);
      setAllowMultipleVotes(false);
    }

    if (pollType === "multiple_choice") {
      setAllowMultipleVotes(true);
      setMaxSelections((prev) => (prev && prev >= 1 ? prev : 2));
    }
  }, [pollType]);

  const addOption = () => {
    if (pollType === "yes_no") return;
    setOptions([...options, { text: "", image: null, imagePreview: null }]);
  };

  const removeOption = (index: number) => {
    if (pollType === "yes_no") return;
    if (options.length <= 2) {
      toast({
        title: "Error",
        description: "Poll must have at least 2 options",
        variant: "destructive",
      });
      return;
    }
    setOptions(options.filter((_, i) => i !== index));
  };

  const handleImageUpload = (index: number, file: File | null) => {
    if (!file) return;
    
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Error",
        description: "Please upload an image file",
        variant: "destructive",
      });
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      toast({
        title: "Error",
        description: "Image must be less than 2MB",
        variant: "destructive",
      });
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const newOptions = [...options];
      newOptions[index] = {
        ...newOptions[index],
        image: file,
        imagePreview: reader.result as string
      };
      setOptions(newOptions);
    };
    reader.readAsDataURL(file);
  };

  const removeImage = (index: number) => {
    const newOptions = [...options];
    newOptions[index] = {
      ...newOptions[index],
      image: null,
      imagePreview: null
    };
    setOptions(newOptions);
  };

  const updateOption = (index: number, value: string) => {
    if (pollType === "yes_no") return;
    const newOptions = [...options];
    newOptions[index] = { ...newOptions[index], text: value };
    setOptions(newOptions);
  };

  const validateInputs = () => {
    try {
      pollSchema.parse({
        title,
        description,
        startDate,
        endDate,
      });

      if (pollType !== "yes_no") {
        const validOptions = options.filter(opt => opt.text.trim().length > 0);
        if (validOptions.length < 2) {
          toast({
            title: "Error",
            description: "Poll must have at least 2 valid options",
            variant: "destructive",
          });
          return false;
        }
      }

      if (pollType === "multiple_choice" && (!maxSelections || maxSelections < 1)) {
        toast({
          title: "Error",
          description: "Max selections must be at least 1",
          variant: "destructive",
        });
        return false;
      }
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast({
          title: "Error",
          description: error.errors[0].message,
          variant: "destructive",
        });
      }
      return false;
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    if (end <= start) {
      toast({
      title: "Error",
      description: "End date must be after start date",
      variant: "destructive",
    });
      return false;
    }

    return true;
  };

  const handleSubmit = async (publish: boolean) => {
    if (!validateInputs()) return;
    if (!user) {
      toast({
        title: "Error",
        description: "You must be logged in",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      const validOptions = pollType === "yes_no"
        ? options
        : options.filter(opt => opt.text.trim().length > 0);

      // Upload images to Supabase storage
      const uploadOptionImages = async () => {
        const optionsWithUrls = [];
        for (const opt of validOptions) {
          let imageUrl = null;
          if (opt.image) {
            const fileExt = opt.image.name.split('.').pop();
            const fileName = `${crypto.randomUUID()}.${fileExt}`;
            const filePath = `poll-options/${fileName}`;
            
            const { error: uploadError } = await supabase.storage
              .from('poll-images')
              .upload(filePath, opt.image);
            
            if (uploadError) {
              console.error('Upload error:', uploadError);
            } else {
              const { data: urlData } = supabase.storage
                .from('poll-images')
                .getPublicUrl(filePath);
              imageUrl = urlData.publicUrl;
            }
          }
          optionsWithUrls.push({ text: opt.text, imageUrl });
        }
        return optionsWithUrls;
      };

      const optionsWithUrls = await uploadOptionImages();
      const status = publish ? "active" : "draft";

      // Insert the poll
      const { data: pollData, error: pollError } = await supabase
        .from("polls")
        .insert([{
          title,
          description: description || null,
          category: category as any,
          poll_type: pollType as any,
          max_selections: pollType === "multiple_choice" ? maxSelections : 1,
          required_demographics: requiredDemographics,
          start_date: startDate,
          end_date: endDate,
          is_public: isPublic,
          allow_multiple_votes: pollType === "multiple_choice" ? true : allowMultipleVotes,
          collect_demographics: collectDemographics,
          demographics_visibility: demographicsVisibility,
          results_visibility: resultsVisibility,
          status: status as any,
          created_by: user.id,
        }])
        .select()
        .single();

      if (pollError) throw pollError;

      // Insert poll options
      const optionsToInsert = optionsWithUrls.map(opt => ({
        poll_id: pollData.id,
        option_text: opt.text,
        image_url: opt.imageUrl
      }));

      const { error: optionsError } = await supabase
        .from("poll_options")
        .insert(optionsToInsert);

      if (optionsError) throw optionsError;

      toast({
        title: "Success",
        description: publish ? "Poll published successfully!" : "Poll saved as draft",
      });
      navigate("/admin/dashboard");
    } catch (error: any) {
      console.error("Error creating poll:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to create poll",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background py-8 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground">Create Poll</h1>
          <p className="text-muted-foreground">Set up a new verified poll</p>
        </div>

        <div className="space-y-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
              <CardDescription>Core details about your poll</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Poll Title *</Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Enter poll title"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your poll"
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="category">Category *</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger id="category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="politics">Politics</SelectItem>
                    <SelectItem value="sports">Sports</SelectItem>
                    <SelectItem value="entertainment">Entertainment</SelectItem>
                    <SelectItem value="technology">Technology</SelectItem>
                    <SelectItem value="education">Education</SelectItem>
                    <SelectItem value="health">Health</SelectItem>
                    <SelectItem value="business">Business</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="pollType">Poll Type *</Label>
                <Select value={pollType} onValueChange={(value: "single_choice" | "multiple_choice" | "yes_no") => setPollType(value)}>
                  <SelectTrigger id="pollType">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="single_choice">Single Choice</SelectItem>
                    <SelectItem value="multiple_choice">Multiple Choice</SelectItem>
                    <SelectItem value="yes_no">Yes / No</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Poll Options */}
          <Card>
            <CardHeader>
              <CardTitle>Poll Options</CardTitle>
              <CardDescription>Configure voting options</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <Label>Answer Options *</Label>
                {options.map((option, index) => (
                  <div key={index} className="rounded-lg border p-4 space-y-3">
                    <div className="flex gap-2">
                      <Input
                        value={option.text}
                        onChange={(e) => updateOption(index, e.target.value)}
                        disabled={pollType === "yes_no"}
                        placeholder={`Option ${index + 1}`}
                      />
                      {pollType !== "yes_no" && options.length > 2 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => removeOption(index)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                    
                    {/* Image Upload */}
                    {pollType !== "yes_no" && (
                      <div className="flex items-center gap-3">
                        {option.imagePreview ? (
                          <div className="relative">
                            <img 
                              src={option.imagePreview} 
                              alt={`Option ${index + 1}`}
                              className="h-16 w-16 rounded-lg object-cover border"
                            />
                            <Button
                              type="button"
                              variant="destructive"
                              size="icon"
                              className="absolute -top-2 -right-2 h-6 w-6"
                              onClick={() => removeImage(index)}
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          </div>
                        ) : (
                          <label className="flex items-center gap-2 cursor-pointer text-sm text-muted-foreground hover:text-foreground transition-colors">
                            <div className="flex items-center justify-center h-16 w-16 rounded-lg border-2 border-dashed hover:border-primary transition-colors">
                              <ImageIcon className="h-6 w-6" />
                            </div>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => handleImageUpload(index, e.target.files?.[0] || null)}
                            />
                            <span>Add icon/image</span>
                          </label>
                        )}
                      </div>
                    )}
                  </div>
                ))}
                {pollType !== "yes_no" && (
                  <Button type="button" variant="outline" onClick={addOption} className="w-full">
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Add Option
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Settings */}
          <Card>
            <CardHeader>
              <CardTitle>Settings</CardTitle>
              <CardDescription>Configure poll behavior</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {pollType === "multiple_choice" && (
                <div className="space-y-2">
                  <Label htmlFor="maxSelections">Max Selections *</Label>
                  <Input
                    id="maxSelections"
                    type="number"
                    min={1}
                    value={maxSelections}
                    onChange={(e) => setMaxSelections(Number(e.target.value))}
                  />
                </div>
              )}

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="startDate">Start Date & Time *</Label>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                          try {
                            const response = await fetch('https://timeapi.io/api/Time/current/zone?timeZone=UTC');
                            const data = await response.json();
                            setCurrentTime(data.dateTime);
                          } catch (error) {
                            const now = new Date();
                            setCurrentTime(now.toISOString());
                          }
                        }}
                      >
                        Current Time
                      </Button>
                      {currentTime && (
                        <span className="text-sm text-muted-foreground">
                          {new Date(currentTime).toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>
                  <Input
                    id="startDate"
                    type="datetime-local"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="endDate">End Date & Time *</Label>
                  <Input
                    id="endDate"
                    type="datetime-local"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="flex items-center justify-between rounded-lg border border-border p-4">
                  <div className="space-y-0.5">
                    <Label htmlFor="isPublic">Public Poll</Label>
                    <p className="text-sm text-muted-foreground">
                      Make this poll visible to everyone
                    </p>
                  </div>
                  <Switch
                    id="isPublic"
                    checked={isPublic}
                    onCheckedChange={setIsPublic}
                  />
                </div>

                <div className="flex items-center justify-between rounded-lg border border-border p-4">
                  <div className="space-y-0.5">
                    <Label htmlFor="allowMultiple">Allow Multiple Votes</Label>
                    <p className="text-sm text-muted-foreground">
                      Users can select multiple options
                    </p>
                  </div>
                  <Switch
                    id="allowMultiple"
                    checked={pollType === "multiple_choice" ? true : allowMultipleVotes}
                    onCheckedChange={setAllowMultipleVotes}
                    disabled={pollType === "multiple_choice"}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-border p-4">
                <div className="space-y-0.5">
                  <Label htmlFor="collectDemographics">Collect Demographics</Label>
                  <p className="text-sm text-muted-foreground">
                    Collect age, gender, profession, education, and location
                  </p>
                </div>
                <Switch
                  id="collectDemographics"
                  checked={collectDemographics}
                  onCheckedChange={setCollectDemographics}
                />
              </div>

              {collectDemographics && (
                <>
                  <div className="flex items-center justify-between rounded-lg border border-border p-4">
                    <div className="space-y-0.5">
                      <Label htmlFor="requiredDemographics">Required Demographics</Label>
                      <p className="text-sm text-muted-foreground">
                        Make demographics mandatory for all participants
                      </p>
                    </div>
                    <Switch
                      id="requiredDemographics"
                      checked={requiredDemographics}
                      onCheckedChange={setRequiredDemographics}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="demographicsVisibility">Demographics Visibility</Label>
                    <Select value={demographicsVisibility} onValueChange={(value: "public" | "admin_only") => setDemographicsVisibility(value)}>
                      <SelectTrigger id="demographicsVisibility">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="public">Public - Anyone can view demographic insights</SelectItem>
                        <SelectItem value="admin_only">Admin Only - Only administrators can view demographic insights</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </>
              )}

              <div className="space-y-2">
                <Label htmlFor="resultsVisibility">Results Visibility</Label>
                <Select value={resultsVisibility} onValueChange={(value: "live" | "after_close") => setResultsVisibility(value)}>
                  <SelectTrigger id="resultsVisibility">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="live">Live - Show results in real-time</SelectItem>
                    <SelectItem value="after_close">After Close - Show results only after poll ends</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex gap-4">
            <Button
              variant="outline"
              onClick={() => handleSubmit(false)}
              disabled={loading}
            >
              Save as Draft
            </Button>
            <Button
              onClick={() => handleSubmit(true)}
              disabled={loading}
              className="flex-1"
            >
              {loading ? "Publishing..." : "Publish Poll"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreatePoll;