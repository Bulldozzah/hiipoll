import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { BarChart3, CalendarRange, Edit, Eye, EyeOff, Search, Trash2, Users, Vote } from "lucide-react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

const ManagePolls = () => {
  const [polls, setPolls] = useState<any[]>([]);
  const [filteredPolls, setFilteredPolls] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [pollToDelete, setPollToDelete] = useState<any | null>(null);
  const [editingPoll, setEditingPoll] = useState<any | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    title: "",
    description: "",
    category: "",
    status: "",
    visibility: true,
    demographics_visibility: "admin_only"
  });
  const { toast } = useToast();

  useEffect(() => {
    fetchPolls();
  }, []);

  useEffect(() => {
    filterPolls();
  }, [polls, searchQuery, statusFilter]);

  const fetchPolls = async () => {
    try {
      const { data, error } = await supabase
        .from("polls")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setPolls(data || []);
    } catch (error) {
      console.error("Error fetching polls:", error);
      toast({
        title: "Error",
        description: "Failed to load polls",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const filterPolls = () => {
    let filtered = polls;

    if (statusFilter !== "all") {
      filtered = filtered.filter(poll => poll.status === statusFilter);
    }

    if (searchQuery) {
      filtered = filtered.filter(poll =>
        poll.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        poll.description?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    setFilteredPolls(filtered);
  };

  const handleDeleteClick = (poll: any) => {
    setPollToDelete(poll);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!pollToDelete?.id) return;

    try {
      const { error } = await supabase
        .from("polls")
        .delete()
        .eq("id", pollToDelete.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Poll deleted successfully",
      });

      fetchPolls();
    } catch (error) {
      console.error("Error deleting poll:", error);
      toast({
        title: "Error",
        description: "Failed to delete poll",
        variant: "destructive",
      });
    } finally {
      setDeleteDialogOpen(false);
      setPollToDelete(null);
    }
  };

  const handleEditClick = (poll: any) => {
    setEditingPoll(poll);
    setEditForm({
      title: poll.title,
      description: poll.description || "",
      category: poll.category,
      status: poll.status,
      visibility: poll.is_public,
      demographics_visibility: poll.demographics_visibility || "admin_only"
    });
    setEditDialogOpen(true);
  };

  const handleEditSave = async () => {
    if (!editingPoll?.id) return;

    try {
      const { error } = await (supabase as any)
        .from("polls")
        .update({
          title: editForm.title,
          description: editForm.description || null,
          category: editForm.category,
          status: editForm.status,
          is_public: editForm.visibility,
          demographics_visibility: editForm.demographics_visibility
        })
        .eq("id", editingPoll.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Poll updated successfully",
      });

      fetchPolls();
    } catch (error) {
      console.error("Error updating poll:", error);
      toast({
        title: "Error",
        description: "Failed to update poll",
        variant: "destructive",
      });
    } finally {
      setEditDialogOpen(false);
      setEditingPoll(null);
    }
  };

  const handleToggleVisibility = async (poll: any) => {
    try {
      const { error } = await supabase
        .from("polls")
        .update({ is_public: !poll.is_public })
        .eq("id", poll.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: `Poll is now ${!poll.is_public ? 'visible' : 'hidden'}`,
      });

      fetchPolls();
    } catch (error) {
      console.error("Error toggling visibility:", error);
      toast({
        title: "Error",
        description: "Failed to update visibility",
        variant: "destructive",
      });
    }
  };

  const handleToggleDemographicsVisibility = async (poll: any) => {
    const newVisibility = poll.demographics_visibility === 'public' ? 'admin_only' : 'public';
    try {
      const { error } = await (supabase as any)
        .from("polls")
        .update({ demographics_visibility: newVisibility })
        .eq("id", poll.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: `Demographics are now ${newVisibility === 'public' ? 'public' : 'admin only'}`,
      });

      fetchPolls();
    } catch (error) {
      console.error("Error toggling demographics visibility:", error);
      toast({
        title: "Error",
        description: "Failed to update demographics visibility",
        variant: "destructive",
      });
    }
  };

  const handleToggleStatus = async (poll: any) => {
    const newStatus = poll.status === 'active' ? 'closed' : 'active';
    try {
      const { error } = await supabase
        .from("polls")
        .update({ status: newStatus })
        .eq("id", poll.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: `Poll is now ${newStatus}`,
      });

      fetchPolls();
    } catch (error) {
      console.error("Error toggling status:", error);
      toast({
        title: "Error",
        description: "Failed to update poll status",
        variant: "destructive",
      });
    }
  };

  const handleToggleParticipation = async (poll: any) => {
    try {
      const { error } = await (supabase as any)
        .from("polls")
        .update({ allow_participation: !poll.allow_participation })
        .eq("id", poll.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: `Participation is now ${!poll.allow_participation ? 'enabled' : 'disabled'}`,
      });

      fetchPolls();
    } catch (error) {
      console.error("Error toggling participation:", error);
      toast({
        title: "Error",
        description: "Failed to update participation setting",
        variant: "destructive",
      });
    }
  };

  const handleClosePoll = async (poll: any) => {
    try {
      const { error } = await supabase
        .from("polls")
        .update({ status: 'closed' })
        .eq("id", poll.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Poll has been closed",
      });

      fetchPolls();
    } catch (error) {
      console.error("Error closing poll:", error);
      toast({
        title: "Error",
        description: "Failed to close poll",
        variant: "destructive",
      });
    }
  };

  const getStatusMeta = (status: string) => {
    const meta: Record<
      string,
      {
        label: string;
        badgeClassName: string;
        dotClassName: string;
      }
    > = {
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

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      governance: "bg-purple-100 text-purple-800",
      community: "bg-blue-100 text-blue-800",
      education: "bg-green-100 text-green-800",
      health: "bg-red-100 text-red-800",
      environment: "bg-teal-100 text-teal-800",
      other: "bg-gray-100 text-gray-800",
    };
    return colors[category] || "bg-gray-100 text-gray-800";
  };

  const getStatusCount = (status: string) => {
    if (status === "all") return polls.length;
    return polls.filter(poll => poll.status === status).length;
  };

  const getPollCountLabel = (count: number) => {
    return count === 1 ? "1 Poll" : `${count} Polls`;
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
          <h1 className="text-3xl font-bold text-foreground">Manage Polls</h1>
          <p className="text-muted-foreground">View, edit, and manage all your polls</p>
        </div>

        {/* Filter Card */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search polls by title or description..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>

              <Tabs value={statusFilter} onValueChange={setStatusFilter} className="w-full lg:w-[420px]">
                <TabsList className="grid w-full grid-cols-5">
                  <TabsTrigger value="all">All</TabsTrigger>
                  <TabsTrigger value="active">Active</TabsTrigger>
                  <TabsTrigger value="scheduled">Scheduled</TabsTrigger>
                  <TabsTrigger value="draft">Draft</TabsTrigger>
                  <TabsTrigger value="closed">Closed</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </CardContent>
        </Card>

        {/* Polls List Card */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{getPollCountLabel(filteredPolls.length)}</CardTitle>
            <div className="text-sm text-muted-foreground">
              {statusFilter === "all" ? "All" : getStatusMeta(statusFilter).label} ({getStatusCount(statusFilter)})
            </div>
          </CardHeader>
          <CardContent>
            {filteredPolls.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted">
                  <Vote className="h-8 w-8 text-muted-foreground" />
                </div>
                <div className="mt-4 text-lg font-semibold text-foreground">No polls found</div>
                <div className="mt-1 text-sm text-muted-foreground">
                  {searchQuery || statusFilter !== "all" ? "Try adjusting your filters" : "Create your first poll to get started"}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredPolls.map((poll) => {
                  const statusMeta = getStatusMeta(poll.status);
                  const startLabel = poll.start_date ? format(new Date(poll.start_date), "MMM d") : "-";
                  const endLabel = poll.end_date ? format(new Date(poll.end_date), "MMM d, yyyy") : "-";

                  return (
                    <Card key={poll.id} className="transition-colors hover:bg-accent/20">
                      <CardContent className="pt-6">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-6">
                          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary/60">
                            <Vote className="h-8 w-8 text-primary-foreground" />
                          </div>

                          <div className="flex-1">
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                              <div>
                                <div className="text-lg font-semibold text-foreground">{poll.title}</div>
                                {poll.description && (
                                  <div className="mt-1 line-clamp-2 text-sm text-muted-foreground">{poll.description}</div>
                                )}
                              </div>

                              <Badge variant="outline" className={`gap-2 ${statusMeta.badgeClassName}`}>
                                <span className={`inline-block h-2 w-2 rounded-full ${statusMeta.dotClassName}`} />
                                {statusMeta.label}
                              </Badge>
                            </div>

                            <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
                              <div className="inline-flex items-center gap-2">
                                <Users className="h-4 w-4" />
                                <span>{poll.total_votes || 0} votes</span>
                              </div>
                              <div className="inline-flex items-center gap-2">
                                <CalendarRange className="h-4 w-4" />
                                <span>{startLabel} - {endLabel}</span>
                              </div>
                              <Badge variant="secondary" className="capitalize">
                                {poll.organization || "N/A"}
                              </Badge>
                              <Badge variant="outline" className={`capitalize ${getCategoryColor(poll.category)}`}>
                                {poll.category}
                              </Badge>
                            </div>

                            <div className="mt-4 space-y-3">
                              {/* Action Buttons Row */}
                              <div className="flex flex-wrap gap-2">
                                <Button variant="outline" asChild>
                                  <Link to={`/polls/${poll.id}/results`}>
                                    <BarChart3 className="mr-2 h-4 w-4" />
                                    View Results
                                  </Link>
                                </Button>

                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleEditClick(poll)}
                                >
                                  <Edit className="mr-2 h-4 w-4" />
                                  Edit
                                </Button>

                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-destructive hover:text-destructive"
                                  onClick={() => handleDeleteClick(poll)}
                                >
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  Delete
                                </Button>
                              </div>

                              {/* Toggle Switches Row */}
                              <div className="flex flex-wrap gap-2">
                                <div className="flex items-center space-x-2 border rounded-md px-3 py-1">
                                  <Switch
                                    checked={poll.is_public}
                                    onCheckedChange={() => handleToggleVisibility(poll)}
                                  />
                                  <span className="text-sm">Users can see</span>
                                </div>

                                <div className="flex items-center space-x-2 border rounded-md px-3 py-1">
                                  <Switch
                                    checked={poll.demographics_visibility === 'public'}
                                    onCheckedChange={() => handleToggleDemographicsVisibility(poll)}
                                  />
                                  <span className="text-sm">Show demographics</span>
                                </div>

                                <div className="flex items-center space-x-2 border rounded-md px-3 py-1">
                                  <Switch
                                    checked={poll.status === 'active'}
                                    onCheckedChange={() => handleToggleStatus(poll)}
                                  />
                                  <span className="text-sm">Allow voting</span>
                                </div>

                                <div className="flex items-center space-x-2 border rounded-md px-3 py-1">
                                  <Switch
                                    checked={poll.status !== 'closed'}
                                    onCheckedChange={() => handleClosePoll(poll)}
                                  />
                                  <span className="text-sm">Open</span>
                                </div>

                                <div className="flex items-center space-x-2 border rounded-md px-3 py-1">
                                  <Switch
                                    checked={poll.allow_participation !== false}
                                    onCheckedChange={() => handleToggleParticipation(poll)}
                                  />
                                  <span className="text-sm">Participate</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Poll</AlertDialogTitle>
            <AlertDialogDescription>
              {pollToDelete?.title ? `This will permanently delete "${pollToDelete.title}" and you will lose all votes.` : "This action cannot be undone."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConfirm}>Delete Poll</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Edit Poll Dialog */}
      <AlertDialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <AlertDialogContent className="max-w-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Edit Poll</AlertDialogTitle>
            <AlertDialogDescription>
              Update poll details and settings
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <label htmlFor="title" className="text-sm font-medium">Title</label>
              <Input
                id="title"
                value={editForm.title}
                onChange={(e) => setEditForm(prev => ({ ...prev, title: e.target.value }))}
                placeholder="Enter poll title"
              />
            </div>
            <div className="grid gap-2">
              <label htmlFor="description" className="text-sm font-medium">Description</label>
              <Input
                id="description"
                value={editForm.description}
                onChange={(e) => setEditForm(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Enter poll description"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <label htmlFor="category" className="text-sm font-medium">Category</label>
                <Select value={editForm.category} onValueChange={(value) => setEditForm(prev => ({ ...prev, category: value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="politics">Politics</SelectItem>
                    <SelectItem value="entertainment">Entertainment</SelectItem>
                    <SelectItem value="sports">Sports</SelectItem>
                    <SelectItem value="technology">Technology</SelectItem>
                    <SelectItem value="lifestyle">Lifestyle</SelectItem>
                    <SelectItem value="education">Education</SelectItem>
                    <SelectItem value="health">Health</SelectItem>
                    <SelectItem value="business">Business</SelectItem>
                    <SelectItem value="governance">Governance</SelectItem>
                    <SelectItem value="community">Community</SelectItem>
                    <SelectItem value="environment">Environment</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <label htmlFor="status" className="text-sm font-medium">Status</label>
                <Select value={editForm.status} onValueChange={(value) => setEditForm(prev => ({ ...prev, status: value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="scheduled">Scheduled</SelectItem>
                    <SelectItem value="closed">Closed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center space-x-2">
                <Switch
                  id="visibility"
                  checked={editForm.visibility}
                  onCheckedChange={(checked) => setEditForm(prev => ({ ...prev, visibility: checked }))}
                />
                <label htmlFor="visibility" className="text-sm font-medium">Publicly Visible</label>
              </div>
              <div className="grid gap-2">
                <label htmlFor="demographics-visibility" className="text-sm font-medium">Demographics Visibility</label>
                <Select value={editForm.demographics_visibility} onValueChange={(value) => setEditForm(prev => ({ ...prev, demographics_visibility: value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select visibility" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="public">Public</SelectItem>
                    <SelectItem value="admin_only">Admin Only</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleEditSave}>Save Changes</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default ManagePolls;
