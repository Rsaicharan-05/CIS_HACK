import { useState } from "react";
import { Link, useParams } from "wouter";
import { PageContainer } from "@/components/layout";
import { Card, Button, Badge } from "@/components/ui";
import { useGetTournaments, useGetTournament, useGetTournamentLeaderboard, useGetTournamentFixtures, useGetTeams, useJoinTournament } from "@workspace/api-client-react";
import { Trophy, Calendar, Users, AlertCircle, Loader2 } from "lucide-react";
import { format, parseISO } from "date-fns";
import { useToast } from "@/hooks/use-toast";

export function TournamentsList() {
  const { data: tournaments = [], isLoading } = useGetTournaments();

  return (
    <PageContainer>
      <div className="mb-8">
        <h1 className="text-4xl font-display font-bold">Tournaments</h1>
        <p className="text-muted-foreground mt-2">Join competitive leagues and track your team's progress.</p>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tournaments.map(tournament => (
            <Link key={tournament.id} href={`/tournaments/${tournament.id}`}>
              <Card className="p-6 h-full flex flex-col hover:border-primary hover:shadow-lg transition-all group">
                <div className="flex justify-between items-start mb-4">
                  <Badge variant={tournament.status === 'registration_open' ? 'success' : 'outline'} className="uppercase text-[10px] tracking-wider">
                    {tournament.status.replace('_', ' ')}
                  </Badge>
                  <div className="bg-primary/10 text-primary p-2 rounded-lg group-hover:scale-110 transition-transform">
                    <Trophy className="w-5 h-5" />
                  </div>
                </div>
                
                <h3 className="text-xl font-bold mb-2">{tournament.name}</h3>
                <p className="text-sm text-muted-foreground mb-6 line-clamp-2 flex-1">{tournament.description}</p>
                
                <div className="space-y-2 text-sm font-medium text-foreground bg-gray-50 p-3 rounded-lg">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Sport</span>
                    <span>{tournament.sport}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Starts</span>
                    <span>{format(parseISO(tournament.startDate), 'MMM do')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Teams</span>
                    <span className={tournament.teamCount >= tournament.maxTeams ? "text-red-500" : "text-primary"}>
                      {tournament.teamCount} / {tournament.maxTeams}
                    </span>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </PageContainer>
  );
}

export function TournamentDetail() {
  const { id } = useParams();
  const tId = parseInt(id || "0");
  const { data: tournament, isLoading } = useGetTournament(tId);
  const { data: leaderboard = [] } = useGetTournamentLeaderboard(tId);
  const { data: fixtures = [] } = useGetTournamentFixtures(tId);
  const { data: userTeams = [] } = useGetTeams();
  const joinMutation = useJoinTournament();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<"overview" | "leaderboard" | "fixtures">("overview");

  if (isLoading) return <PageContainer><div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin" /></div></PageContainer>;
  if (!tournament) return <PageContainer>Tournament not found</PageContainer>;

  const eligibleTeams = userTeams.filter(t => t.sport.toLowerCase() === tournament.sport.toLowerCase());

  const handleJoin = (teamId: number) => {
    if (window.confirm("Join tournament with this team?")) {
      joinMutation.mutate({ id: tId, data: { teamId } }, {
        onSuccess: () => {
          toast({ title: "Successfully joined!", description: "Your team is now in the tournament." });
        },
        onError: (err: any) => {
          toast({ variant: "destructive", title: "Could not join", description: err.data?.error || "Registration might be closed." });
        }
      });
    }
  };

  return (
    <PageContainer>
      {/* Header */}
      <div className="bg-gradient-to-r from-gray-900 to-primary/90 rounded-3xl p-8 md:p-12 text-white mb-8 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 opacity-10 pointer-events-none transform translate-x-1/4 -translate-y-1/4">
          <Trophy className="w-96 h-96" />
        </div>
        <div className="relative z-10">
          <Badge className="bg-white/20 text-white hover:bg-white/30 border-none mb-4 backdrop-blur-sm uppercase">{tournament.status.replace('_', ' ')}</Badge>
          <h1 className="text-4xl md:text-5xl font-display font-bold mb-4">{tournament.name}</h1>
          <p className="text-gray-200 max-w-2xl text-lg mb-8">{tournament.description}</p>
          
          <div className="flex flex-wrap gap-6 text-sm font-medium">
            <div className="flex items-center gap-2 bg-black/20 px-4 py-2 rounded-xl backdrop-blur-sm">
              <Calendar className="w-4 h-4 text-primary" />
              {format(parseISO(tournament.startDate), 'MMM do')} - {format(parseISO(tournament.endDate), 'MMM do, yyyy')}
            </div>
            <div className="flex items-center gap-2 bg-black/20 px-4 py-2 rounded-xl backdrop-blur-sm">
              <Users className="w-4 h-4 text-primary" />
              {tournament.teamCount} / {tournament.maxTeams} Teams
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-border mb-8 overflow-x-auto no-scrollbar">
        {["overview", "leaderboard", "fixtures"].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab as any)}
            className={`px-6 py-3 font-semibold text-sm capitalize transition-colors border-b-2 whitespace-nowrap ${
              activeTab === tab ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="min-h-[400px]">
        {activeTab === "overview" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <Card className="p-6">
              <h3 className="text-xl font-bold mb-4">Registration</h3>
              {tournament.status === 'registration_open' ? (
                <div>
                  <p className="text-muted-foreground mb-6">Select one of your eligible teams to join this tournament.</p>
                  {eligibleTeams.length > 0 ? (
                    <div className="space-y-3">
                      {eligibleTeams.map(team => (
                        <div key={team.id} className="flex items-center justify-between p-3 border rounded-xl bg-gray-50">
                          <span className="font-semibold">{team.name}</span>
                          <Button size="sm" onClick={() => handleJoin(team.id)} disabled={joinMutation.isPending}>Join</Button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center p-6 bg-yellow-50 text-yellow-800 rounded-xl flex flex-col items-center">
                      <AlertCircle className="w-8 h-8 mb-2" />
                      <p className="font-medium">No eligible teams found.</p>
                      <p className="text-sm mt-1">You need a team playing {tournament.sport} to join.</p>
                      <Link href="/teams"><Button className="mt-4 bg-yellow-600 hover:bg-yellow-700">Create Team</Button></Link>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center p-8 bg-gray-50 rounded-xl text-muted-foreground">
                  Registration is currently closed.
                </div>
              )}
            </Card>
          </div>
        )}

        {activeTab === "leaderboard" && (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-muted text-muted-foreground uppercase text-xs">
                  <tr>
                    <th className="px-6 py-4">Rank</th>
                    <th className="px-6 py-4">Team</th>
                    <th className="px-4 py-4 text-center">P</th>
                    <th className="px-4 py-4 text-center">W</th>
                    <th className="px-4 py-4 text-center">D</th>
                    <th className="px-4 py-4 text-center">L</th>
                    <th className="px-4 py-4 text-center">GF</th>
                    <th className="px-4 py-4 text-center">GA</th>
                    <th className="px-6 py-4 text-center font-bold text-primary">Pts</th>
                  </tr>
                </thead>
                <tbody>
                  {leaderboard.length === 0 ? (
                    <tr><td colSpan={9} className="text-center py-12 text-muted-foreground">No data available yet.</td></tr>
                  ) : leaderboard.map((entry, idx) => (
                    <tr key={entry.teamId} className="border-b last:border-0 hover:bg-gray-50">
                      <td className="px-6 py-4 font-bold text-gray-500">{idx + 1}</td>
                      <td className="px-6 py-4 font-bold">{entry.teamName}</td>
                      <td className="px-4 py-4 text-center">{entry.played}</td>
                      <td className="px-4 py-4 text-center">{entry.won}</td>
                      <td className="px-4 py-4 text-center">{entry.drawn}</td>
                      <td className="px-4 py-4 text-center">{entry.lost}</td>
                      <td className="px-4 py-4 text-center">{entry.goalsFor}</td>
                      <td className="px-4 py-4 text-center">{entry.goalsAgainst}</td>
                      <td className="px-6 py-4 text-center font-bold text-lg text-primary">{entry.points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {activeTab === "fixtures" && (
          <div className="space-y-8">
            {fixtures.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground bg-white border rounded-2xl">Fixtures have not been generated yet.</div>
            ) : (
              // Group fixtures by round (simplified)
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {fixtures.map(fixture => (
                  <Card key={fixture.id} className="p-4 flex flex-col justify-center text-center relative overflow-hidden">
                    <div className="absolute top-2 right-2"><Badge variant="outline" className="text-[10px]">Round {fixture.round}</Badge></div>
                    <div className="flex items-center justify-between mt-4">
                      <div className="flex-1 font-bold truncate">{fixture.homeTeamName || `Team ${fixture.homeTeamId}`}</div>
                      <div className="px-4 font-display font-black text-xl text-primary bg-primary/10 rounded-lg mx-2 min-w-[80px]">
                        {fixture.status === 'completed' ? `${fixture.homeScore} - ${fixture.awayScore}` : 'VS'}
                      </div>
                      <div className="flex-1 font-bold truncate">{fixture.awayTeamName || `Team ${fixture.awayTeamId}`}</div>
                    </div>
                    {fixture.scheduledDate && <div className="text-xs text-muted-foreground mt-4">{format(parseISO(fixture.scheduledDate), 'MMM do, h:mm a')}</div>}
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

    </PageContainer>
  );
}
