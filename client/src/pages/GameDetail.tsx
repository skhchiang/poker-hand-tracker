import { useQuery } from "@tanstack/react-query";
import { useParams, Link, useLocation } from "wouter";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableFooter,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Calendar, Trophy } from "lucide-react";
import type { GameSessionWithData, GameState, HandData, SessionStatus } from "@shared/schema";

export default function GameDetail() {
  const params = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const gameId = parseInt(params.id || "0", 10);

  const { data: session, isLoading, error } = useQuery<GameSessionWithData>({
    queryKey: ["/api/games", gameId],
    enabled: !isNaN(gameId) && gameId > 0,
  });

  const isCompleted = session?.status === "completed";

  useEffect(() => {
    if (session && !isCompleted) {
      navigate(`/session/${gameId}`);
    }
  }, [session, isCompleted, gameId, navigate]);

  const formatDate = (dateString: string | Date) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getGameState = (): GameState | null => {
    if (!session?.gameData?.finalStateJson) return null;
    return session.gameData.finalStateJson as GameState;
  };

  const getSortedPlayersByTotal = (gameState: GameState): Array<{ player: string; total: number }> => {
    return gameState.players
      .map((player) => ({
        player,
        total: gameState.totals[player] || 0,
      }))
      .sort((a, b) => b.total - a.total);
  };

  const getHandLabel = (hand: HandData, index: number, hands: HandData[]): string => {
    if (hand.type === "buy-in") {
      return "Buy-In (Top-up)";
    }
    const handNumber = hands
      .slice(0, index + 1)
      .filter((h) => h.type === "hand").length;
    return `Hand ${handNumber}`;
  };

  const calculateRowBalance = (hand: HandData): number => {
    return Object.values(hand.results).reduce((sum, val) => sum + val, 0);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-4 md:p-8">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex items-center gap-4">
            <Skeleton className="h-10 w-10" />
            <Skeleton className="h-8 w-64" />
          </div>
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-96 w-full" />
        </div>
      </div>
    );
  }

  if (error || !session) {
    return (
      <div className="min-h-screen bg-background p-4 md:p-8">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="icon" data-testid="button-back-home">
                <ArrowLeft className="w-5 h-5" />
              </Button>
            </Link>
            <h1 className="text-2xl font-semibold">Game Not Found</h1>
          </div>
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground">
                The game session you're looking for doesn't exist or has been deleted.
              </p>
              <Link href="/">
                <Button className="mt-4" data-testid="button-go-home">
                  Go Home
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (!isCompleted) {
    return null;
  }

  const gameState = getGameState();
  if (!gameState) {
    return (
      <div className="min-h-screen bg-background p-4 md:p-8">
        <div className="max-w-6xl mx-auto">
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground">Game data is unavailable.</p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const sortedPlayers = getSortedPlayersByTotal(gameState);

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/">
            <Button variant="ghost" size="icon" data-testid="button-back-home">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-semibold" data-testid="text-game-title">
                {session.title}
              </h1>
              <Badge 
                variant="secondary"
                className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                data-testid="badge-status-completed"
              >
                Completed
              </Badge>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="w-4 h-4" />
              <span data-testid="text-game-date">{formatDate(session.createdAt)}</span>
            </div>
          </div>
        </div>

        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2">
              <Trophy className="w-5 h-5" />
              Final Results
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {sortedPlayers.map((item, index) => (
                <div
                  key={item.player}
                  className={`p-4 rounded-md ${
                    index === 0
                      ? "bg-accent/50"
                      : "bg-muted/30"
                  }`}
                  data-testid={`card-player-result-${item.player}`}
                >
                  <div className="text-sm text-muted-foreground">
                    {index === 0 ? "Winner" : `#${index + 1}`}
                  </div>
                  <div className="font-semibold truncate">{item.player}</div>
                  <div
                    className={`text-lg font-bold tabular-nums ${
                      item.total > 0
                        ? "text-green-600 dark:text-green-400"
                        : item.total < 0
                          ? "text-red-600 dark:text-red-400"
                          : ""
                    }`}
                  >
                    {item.total >= 0 ? "+" : ""}
                    {item.total.toFixed(2)}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-4">
            <CardTitle>Game Ledger</CardTitle>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="w-32 font-semibold text-foreground">
                    Hand
                  </TableHead>
                  {gameState.players.map((player) => (
                    <TableHead
                      key={player}
                      className="min-w-24 font-semibold text-foreground"
                    >
                      {player}
                    </TableHead>
                  ))}
                  <TableHead className="w-24 font-semibold text-foreground text-right">
                    Balance
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow className="bg-accent/30">
                  <TableCell className="font-medium">Buy-In</TableCell>
                  {gameState.players.map((player) => (
                    <TableCell
                      key={player}
                      className="text-right tabular-nums"
                    >
                      {(gameState.buyIns[player] || 0).toFixed(2)}
                    </TableCell>
                  ))}
                  <TableCell className="text-right text-muted-foreground">
                    —
                  </TableCell>
                </TableRow>
                {gameState.hands.map((hand, index) => {
                  const balance = calculateRowBalance(hand);
                  const isHand = hand.type === "hand";
                  return (
                    <TableRow
                      key={hand.id}
                      className={!isHand ? "bg-accent/20" : ""}
                    >
                      <TableCell
                        className={`font-medium ${!isHand ? "text-muted-foreground" : ""}`}
                      >
                        {getHandLabel(hand, index, gameState.hands)}
                      </TableCell>
                      {gameState.players.map((player) => (
                        <TableCell
                          key={player}
                          className="text-right tabular-nums"
                        >
                          {(hand.results[player] || 0).toFixed(2)}
                        </TableCell>
                      ))}
                      <TableCell
                        className={`text-right tabular-nums font-medium ${
                          isHand && balance !== 0
                            ? "text-red-600 dark:text-red-400"
                            : "text-muted-foreground"
                        }`}
                      >
                        {isHand ? balance.toFixed(2) : "—"}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
              <TableFooter>
                <TableRow className="bg-muted/70 font-semibold">
                  <TableCell>Total Net</TableCell>
                  {gameState.players.map((player) => {
                    const total = gameState.totals[player] || 0;
                    return (
                      <TableCell
                        key={player}
                        className={`text-right tabular-nums ${
                          total > 0
                            ? "text-green-600 dark:text-green-400"
                            : total < 0
                              ? "text-red-600 dark:text-red-400"
                              : ""
                        }`}
                      >
                        {total >= 0 ? "+" : ""}
                        {total.toFixed(2)}
                      </TableCell>
                    );
                  })}
                  <TableCell className="text-right text-muted-foreground">
                    —
                  </TableCell>
                </TableRow>
                <TableRow className="bg-muted/50 font-semibold">
                  <TableCell>Net Profit/Loss</TableCell>
                  {gameState.players.map((player) => {
                    const profitLoss = gameState.profitLoss[player] || 0;
                    return (
                      <TableCell
                        key={player}
                        className={`text-right tabular-nums ${
                          profitLoss > 0
                            ? "text-green-600 dark:text-green-400"
                            : profitLoss < 0
                              ? "text-red-600 dark:text-red-400"
                              : ""
                        }`}
                      >
                        {profitLoss >= 0 ? "+" : ""}
                        {profitLoss.toFixed(2)}
                      </TableCell>
                    );
                  })}
                  <TableCell className="text-right text-muted-foreground">
                    —
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
