import { useState } from "react";
import { PageContainer } from "@/components/layout";
import { Card, Button, Input, Label, Badge } from "@/components/ui";
import { useGetTeams, useCreateTeam } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { Users, Plus, Loader2, Shield } from "lucide-react";
import { format, parseISO } from "date-fns";

export function TeamsList() {
  const { data: teams = [], isLoading, refetch } = useGetTeams();
  const createMutation = useCreateTeam();
  const { toast } = useToast();

  const [isCreating, setIsCreating] = useState(false);
  const [name, setName] = useState("");
  const [sport, setSport] = useState("Basketball");

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate(
      { data: { name, sport } },
      {
        onSuccess: () => {
          toast({ title: "Team created!" });
          setIsCreating(false);
          setName("");
          refetch();
        },
        onError: () => {
          toast({ variant: "destructive", title: "Failed to create team" });
        }
      }
    );
  };

  return (
    <PageContainer>
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-display font-bold">My Teams</h1>
          <p className="text-muted-foreground mt-2">Manage your squads for tournaments.</p>
        </div>
        {!isCreating && (
          <Button onClick={() => setIsCreating(true)}><Plus className="w-4 h-4 mr-2"/> Create Team</Button>
        )}
      </div>

      {isCreating && (
        <Card className="p-6 mb-8 bg-blue-50/50 border-blue-100">
          <h3 className="font-bold text-lg mb-4">Create New Team</h3>
          <form onSubmit={handleCreate} className="flex flex-col md:flex-row gap-4 items-end">
            <div className="flex-1 w-full">
              <Label htmlFor="name">Team Name</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required className="bg-white" />
            </div>
            <div className="flex-1 w-full">
              <Label htmlFor="sport">Sport</Label>
              <select 
                id="sport" 
                value={sport} 
                onChange={(e) => setSport(e.target.value)}
                className="flex h-12 w-full rounded-xl border-2 border-input bg-white px-4 py-2 text-sm focus-visible:outline-none focus-visible:border-primary"
              >
                <option value="Basketball">Basketball</option>
                <option value="Football">Football</option>
                <option value="Volleyball">Volleyball</option>
                <option value="Tennis">Tennis</option>
                <option value="Cricket">Cricket</option>
              </select>
            </div>
            <div className="flex gap-2 w-full md:w-auto">
              <Button type="button" variant="outline" onClick={() => setIsCreating(false)}>Cancel</Button>
              <Button type="submit" isLoading={createMutation.isPending}>Save Team</Button>
            </div>
          </form>
        </Card>
      )}

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {teams.map((team) => (
            <Card key={team.id} className="p-6 hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start mb-4">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
                  <Shield className="w-6 h-6" />
                </div>
                <Badge variant="outline">{team.sport}</Badge>
              </div>
              <h3 className="text-xl font-bold mb-1">{team.name}</h3>
              <p className="text-sm text-muted-foreground mb-4">Created {format(parseISO(team.createdAt), 'MMM do, yyyy')}</p>
              
              <div className="flex items-center gap-2 text-sm font-medium bg-gray-50 p-3 rounded-lg border">
                <Users className="w-4 h-4 text-muted-foreground" />
                {team.memberCount} Members
              </div>
            </Card>
          ))}
          {teams.length === 0 && !isCreating && (
            <div className="col-span-full text-center py-16 bg-gray-50 rounded-2xl border-2 border-dashed">
              <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-30" />
              <h3 className="text-lg font-bold text-foreground">No teams yet</h3>
              <p className="text-muted-foreground mb-4">Create a team to participate in tournaments.</p>
              <Button onClick={() => setIsCreating(true)}>Create your first team</Button>
            </div>
          )}
        </div>
      )}
    </PageContainer>
  );
}
