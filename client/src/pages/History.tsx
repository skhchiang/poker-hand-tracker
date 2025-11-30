import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Trash2, Calendar, Users } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { GameSessionWithData, GameState } from "@shared/schema";

export default function History() {
  const { toast } = useToast();

  const { data: sessions, isLoading } = useQuery<GameSessionWithData[]>({
    queryKey: ["/api/games"],
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/games/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/games"] });
      toast({
        title: "Game Deleted",
        description: "The game session has been deleted.",
      });
    },
    onError: () => {
      toast({
        title: "Delete Failed",
        description: "Failed to delete the game session.",
        variant: "destructive",
      });
    },
  });

  const formatDate = (dateString: string | Date) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getPlayers = (session: GameSessionWithData): string[] => {
    if (!session.gameData?.finalStateJson) return [];
    const state = session.gameData.finalStateJson as GameState;
    return state.players || [];
  };

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold">Poker Hand Tracker</h1>
          <Link href="/new">
            <Button data-testid="button-new-game">
              <Plus className="w-4 h-4 mr-2" />
              New Game
            </Button>
          </Link>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Card key={i}>
                <CardContent className="p-4">
                  <Skeleton className="h-6 w-48 mb-2" />
                  <Skeleton className="h-4 w-32 mb-2" />
                  <Skeleton className="h-4 w-64" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : sessions && sessions.length > 0 ? (
          <div className="space-y-4">
            {sessions.map((session) => {
              const players = getPlayers(session);
              return (
                <Card
                  key={session.id}
                  className="hover-elevate cursor-pointer"
                  data-testid={`card-session-${session.id}`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-4">
                      <Link href={`/game/${session.id}`} className="flex-1">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Calendar className="w-4 h-4" />
                            <span data-testid={`text-session-date-${session.id}`}>
                              {formatDate(session.createdAt)}
                            </span>
                          </div>
                          <h3
                            className="text-lg font-semibold"
                            data-testid={`text-session-title-${session.id}`}
                          >
                            {session.title}
                          </h3>
                          {players.length > 0 && (
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <Users className="w-4 h-4" />
                              <span data-testid={`text-session-players-${session.id}`}>
                                {players.join(", ")}
                              </span>
                            </div>
                          )}
                        </div>
                      </Link>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="opacity-60 hover:opacity-100"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          deleteMutation.mutate(session.id);
                        }}
                        data-testid={`button-delete-session-${session.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card>
            <CardContent className="py-12 text-center space-y-4">
              <p className="text-muted-foreground" data-testid="text-no-history">
                No saved games yet. Start a new game session to begin tracking.
              </p>
              <Link href="/new">
                <Button data-testid="button-start-first-game">
                  <Plus className="w-4 h-4 mr-2" />
                  Start Your First Game
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
