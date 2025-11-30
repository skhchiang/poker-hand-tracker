import { useState, useCallback, useMemo, useEffect } from "react";
import { Link, useLocation, useParams } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableFooter,
} from "@/components/ui/table";
import { Plus, UserPlus, Trash2, DollarSign, ArrowLeft, Save, CheckCircle, Pause, Edit2, Home, ChevronUp } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { HandData, GameState, GameSessionWithData, SessionStatus } from "@shared/schema";

interface PokerLedgerProps {
  sessionId?: number;
  params?: { id?: string };
}

export default function PokerLedger({ sessionId: propSessionId, params: routeParams }: PokerLedgerProps = {}) {
  const hookParams = useParams<{ id?: string }>();
  const params = routeParams || hookParams;
  const sessionId = propSessionId ?? (params?.id ? parseInt(params.id, 10) : undefined);
  const [, navigate] = useLocation();
  const { toast } = useToast();
  
  const [players, setPlayers] = useState<string[]>([]);
  const [hands, setHands] = useState<HandData[]>([]);
  const [buyIns, setBuyIns] = useState<Record<string, number>>({});
  const [newPlayerName, setNewPlayerName] = useState("");
  const [universalBuyIn, setUniversalBuyIn] = useState("");
  const [sessionStartTime, setSessionStartTime] = useState<Date>(new Date());
  const [sessionTitle, setSessionTitle] = useState("");
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [currentSessionId, setCurrentSessionId] = useState<number | undefined>(sessionId);
  const [sessionStatus, setSessionStatus] = useState<SessionStatus>("active");
  const [isInitialized, setIsInitialized] = useState(!sessionId);
  const [mobilePlayerDialogOpen, setMobilePlayerDialogOpen] = useState(false);
  const [mobileSavePopoverOpen, setMobileSavePopoverOpen] = useState(false);

  const { data: existingSession, isLoading } = useQuery<GameSessionWithData>({
    queryKey: ["/api/games", sessionId],
    enabled: !!sessionId,
  });

  useEffect(() => {
    if (existingSession && existingSession.gameData) {
      const state = existingSession.gameData.finalStateJson as GameState;
      setPlayers(state.players || []);
      setHands(state.hands || []);
      setBuyIns(state.buyIns || {});
      setSessionStartTime(new Date(state.sessionStartTime));
      setSessionTitle(existingSession.title);
      setCurrentSessionId(existingSession.id);
      setSessionStatus(existingSession.status as SessionStatus);
      setIsInitialized(true);
    }
  }, [existingSession]);

  const createSessionMutation = useMutation({
    mutationFn: async (data: { title: string; finalState: GameState }) => {
      const response = await apiRequest("POST", "/api/games", data);
      return response.json();
    },
    onSuccess: (session) => {
      setCurrentSessionId(session.id);
      queryClient.invalidateQueries({ queryKey: ["/api/games"] });
      toast({
        title: "Session Saved",
        description: "Your game session has been saved.",
      });
    },
    onError: () => {
      toast({
        title: "Save Failed",
        description: "Failed to save game session.",
        variant: "destructive",
      });
    },
  });

  const updateSessionMutation = useMutation({
    mutationFn: async (data: { title?: string; finalState?: GameState }) => {
      const response = await apiRequest("PATCH", `/api/games/${currentSessionId}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/games"] });
      queryClient.invalidateQueries({ queryKey: ["/api/games", currentSessionId] });
      toast({
        title: "Session Updated",
        description: "Your game session has been updated.",
      });
    },
    onError: () => {
      toast({
        title: "Update Failed",
        description: "Failed to update game session.",
        variant: "destructive",
      });
    },
  });

  const completeSessionMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/games/${currentSessionId}/complete`);
      return response.json();
    },
    onSuccess: () => {
      setSessionStatus("completed");
      queryClient.invalidateQueries({ queryKey: ["/api/games"] });
      queryClient.invalidateQueries({ queryKey: ["/api/games", currentSessionId] });
      toast({
        title: "Session Completed",
        description: "The game session has been marked as complete. Final results are now visible.",
      });
    },
    onError: () => {
      toast({
        title: "Complete Failed",
        description: "Failed to complete game session.",
        variant: "destructive",
      });
    },
  });

  const addPlayer = useCallback(() => {
    if (sessionStatus === "completed") return;
    const trimmedName = newPlayerName.trim();
    if (trimmedName && !players.includes(trimmedName)) {
      setPlayers((prev) => [...prev, trimmedName]);
      setBuyIns((prev) => ({ ...prev, [trimmedName]: 0 }));
      setHands((prev) =>
        prev.map((hand) => ({
          ...hand,
          results: { ...hand.results, [trimmedName]: 0 },
        }))
      );
      setNewPlayerName("");
    }
  }, [newPlayerName, players, sessionStatus]);

  const removePlayer = useCallback((playerName: string) => {
    if (sessionStatus === "completed") return;
    setPlayers((prev) => prev.filter((p) => p !== playerName));
    setBuyIns((prev) => {
      const newBuyIns = { ...prev };
      delete newBuyIns[playerName];
      return newBuyIns;
    });
    setHands((prev) =>
      prev.map((hand) => {
        const newResults = { ...hand.results };
        delete newResults[playerName];
        return { ...hand, results: newResults };
      })
    );
  }, [sessionStatus]);

  const addHand = useCallback(() => {
    if (sessionStatus === "completed") return;
    const newHand: HandData = {
      id: crypto.randomUUID(),
      type: "hand",
      results: players.reduce(
        (acc, player) => {
          acc[player] = 0;
          return acc;
        },
        {} as Record<string, number>
      ),
    };
    setHands((prev) => [...prev, newHand]);
  }, [players, sessionStatus]);

  const addTopUp = useCallback(() => {
    if (sessionStatus === "completed") return;
    const newTopUp: HandData = {
      id: crypto.randomUUID(),
      type: "buy-in",
      results: players.reduce(
        (acc, player) => {
          acc[player] = 0;
          return acc;
        },
        {} as Record<string, number>
      ),
    };
    setHands((prev) => [...prev, newTopUp]);
  }, [players, sessionStatus]);

  const removeHand = useCallback((handId: string) => {
    if (sessionStatus === "completed") return;
    setHands((prev) => prev.filter((h) => h.id !== handId));
  }, [sessionStatus]);

  const updateBuyIn = useCallback((player: string, value: string) => {
    if (sessionStatus === "completed") return;
    const numValue = value === "" ? 0 : parseFloat(value) || 0;
    setBuyIns((prev) => ({ ...prev, [player]: numValue }));
  }, [sessionStatus]);

  const setAllBuyIns = useCallback(() => {
    if (sessionStatus === "completed") return;
    const numValue = universalBuyIn === "" ? 0 : parseFloat(universalBuyIn) || 0;
    setBuyIns((prev) => {
      const newBuyIns = { ...prev };
      players.forEach((player) => {
        newBuyIns[player] = numValue;
      });
      return newBuyIns;
    });
  }, [universalBuyIn, players, sessionStatus]);

  const updateHandResult = useCallback(
    (handId: string, player: string, value: string) => {
      if (sessionStatus === "completed") return;
      const numValue = value === "" ? 0 : parseFloat(value) || 0;
      setHands((prev) =>
        prev.map((hand) =>
          hand.id === handId
            ? { ...hand, results: { ...hand.results, [player]: numValue } }
            : hand
        )
      );
    },
    [sessionStatus]
  );

  const calculateRowBalance = useCallback((hand: HandData): number => {
    return Object.values(hand.results).reduce((sum, val) => sum + val, 0);
  }, []);

  const calculateTotal = useCallback(
    (player: string): number => {
      const buyIn = buyIns[player] || 0;
      const handResults = hands.reduce(
        (sum, hand) => sum + (hand.results[player] || 0),
        0
      );
      return buyIn + handResults;
    },
    [buyIns, hands]
  );

  const calculateNetProfitLoss = useCallback(
    (player: string): number => {
      return hands
        .filter((hand) => hand.type === "hand")
        .reduce((sum, hand) => sum + (hand.results[player] || 0), 0);
    },
    [hands]
  );

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      addPlayer();
    }
  };

  const handleUniversalBuyInKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      setAllBuyIns();
    }
  };

  const handleTitleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      setIsEditingTitle(false);
      if (currentSessionId && sessionTitle.trim()) {
        updateSessionMutation.mutate({ title: sessionTitle.trim() });
      }
    }
    if (e.key === "Escape") {
      setIsEditingTitle(false);
    }
  };

  const formatTimestamp = (date: Date): string => {
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getHandLabel = (hand: HandData, index: number): string => {
    if (hand.type === "buy-in") {
      return "Buy-In (Top-up)";
    }
    const handNumber = hands
      .slice(0, index + 1)
      .filter((h) => h.type === "hand").length;
    return `Hand ${handNumber}`;
  };

  const gameState: GameState = useMemo(() => {
    const totals: Record<string, number> = {};
    const profitLoss: Record<string, number> = {};

    players.forEach((player) => {
      totals[player] = calculateTotal(player);
      profitLoss[player] = calculateNetProfitLoss(player);
    });

    return {
      players,
      buyIns,
      hands,
      totals,
      profitLoss,
      sessionStartTime: sessionStartTime.toISOString(),
    };
  }, [players, buyIns, hands, sessionStartTime, calculateTotal, calculateNetProfitLoss]);

  const canSaveGame = players.length > 0;
  const isCompleted = sessionStatus === "completed";
  const hasInitialBuyInsSet = useMemo(() => {
    return players.some(player => (buyIns[player] || 0) > 0);
  }, [players, buyIns]);

  const handleSaveAndPause = () => {
    const title = sessionTitle.trim() || `Game ${formatTimestamp(sessionStartTime)}`;
    
    if (currentSessionId) {
      updateSessionMutation.mutate({ title, finalState: gameState }, {
        onSuccess: () => navigate("/"),
      });
    } else {
      createSessionMutation.mutate({ title, finalState: gameState }, {
        onSuccess: () => navigate("/"),
      });
    }
  };

  const handleComplete = () => {
    if (!currentSessionId) {
      const title = sessionTitle.trim() || `Game ${formatTimestamp(sessionStartTime)}`;
      createSessionMutation.mutate({ title, finalState: gameState }, {
        onSuccess: (session) => {
          setCurrentSessionId(session.id);
          setTimeout(() => {
            completeSessionMutation.mutate();
          }, 100);
        },
      });
    } else {
      const title = sessionTitle.trim() || `Game ${formatTimestamp(sessionStartTime)}`;
      updateSessionMutation.mutate({ title, finalState: gameState }, {
        onSuccess: () => {
          completeSessionMutation.mutate();
        },
      });
    }
  };

  if (sessionId && isLoading) {
    return (
      <div className="min-h-screen bg-background p-4 md:p-8">
        <div className="max-w-6xl mx-auto space-y-6">
          <Card>
            <CardHeader>
              <Skeleton className="h-8 w-64" />
              <Skeleton className="h-4 w-48" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-32 w-full" />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (sessionId && !existingSession && isInitialized === false) {
    return (
      <div className="min-h-screen bg-background p-4 md:p-8">
        <div className="max-w-6xl mx-auto space-y-6">
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground">Game session not found.</p>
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

  return (
    <div className="min-h-screen bg-background p-4 md:p-8 pb-24 md:pb-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <Card>
          <CardHeader className="pb-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {isEditingTitle && !isCompleted ? (
                    <Input
                      type="text"
                      value={sessionTitle}
                      onChange={(e) => setSessionTitle(e.target.value)}
                      onKeyDown={handleTitleKeyPress}
                      onBlur={() => {
                        setIsEditingTitle(false);
                        if (currentSessionId && sessionTitle.trim()) {
                          updateSessionMutation.mutate({ title: sessionTitle.trim() });
                        }
                      }}
                      placeholder="Enter session title..."
                      className="text-xl md:text-2xl font-semibold h-auto py-1"
                      autoFocus
                      data-testid="input-session-title"
                    />
                  ) : (
                    <CardTitle 
                      className="text-xl md:text-2xl font-semibold cursor-pointer flex items-center gap-2"
                      onClick={() => !isCompleted && setIsEditingTitle(true)}
                      data-testid="text-session-title"
                    >
                      {sessionTitle || "Poker Hand Tracker"}
                      {!isCompleted && <Edit2 className="w-4 h-4 text-muted-foreground" />}
                    </CardTitle>
                  )}
                </div>
                <p
                  className="text-sm text-muted-foreground"
                  data-testid="text-session-timestamp"
                >
                  Game Session: {formatTimestamp(sessionStartTime)}
                  {isCompleted && (
                    <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                      Completed
                    </span>
                  )}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href="/">
                  <Button variant="ghost" className={!isCompleted ? "hidden md:inline-flex" : ""} data-testid="button-back-home">
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back
                  </Button>
                </Link>
                {!isCompleted && (
                  <div className="hidden md:flex gap-2">
                    <Button
                      variant="outline"
                      onClick={handleSaveAndPause}
                      disabled={!canSaveGame || createSessionMutation.isPending || updateSessionMutation.isPending}
                      data-testid="button-save-pause"
                    >
                      <Pause className="w-4 h-4 mr-2" />
                      Save & Pause
                    </Button>
                    <Button
                      onClick={handleComplete}
                      disabled={!canSaveGame || createSessionMutation.isPending || updateSessionMutation.isPending || completeSessionMutation.isPending}
                      data-testid="button-complete-session"
                    >
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Complete Session
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </CardHeader>
          {!isCompleted && (
            <CardContent className="space-y-4">
              <div className="hidden md:flex flex-col sm:flex-row gap-3">
                <div className="flex-1 flex gap-2">
                  <Input
                    type="text"
                    placeholder="Player Name"
                    value={newPlayerName}
                    onChange={(e) => setNewPlayerName(e.target.value)}
                    onKeyPress={handleKeyPress}
                    className="flex-1"
                    data-testid="input-player-name"
                  />
                  <Button
                    onClick={addPlayer}
                    disabled={!newPlayerName.trim()}
                    data-testid="button-add-player"
                  >
                    <UserPlus className="w-4 h-4 mr-2" />
                    Add Player
                  </Button>
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={addHand}
                    disabled={players.length === 0}
                    variant="secondary"
                    data-testid="button-add-hand"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Hand
                  </Button>
                  <Button
                    onClick={addTopUp}
                    disabled={players.length === 0}
                    variant="outline"
                    data-testid="button-add-topup"
                  >
                    <DollarSign className="w-4 h-4 mr-2" />
                    Add Top-up
                  </Button>
                </div>
              </div>

              {players.length > 0 && !hasInitialBuyInsSet && (
                <div className="flex flex-col sm:flex-row gap-2 items-start sm:items-center pt-2 border-t">
                  <span className="text-sm font-medium text-muted-foreground">
                    Set All Buy-ins:
                  </span>
                  <div className="flex gap-2">
                    <Input
                      type="number"
                      placeholder="Amount"
                      value={universalBuyIn}
                      onChange={(e) => setUniversalBuyIn(e.target.value)}
                      onKeyPress={handleUniversalBuyInKeyPress}
                      className="w-32 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      data-testid="input-universal-buyin"
                    />
                    <Button
                      onClick={setAllBuyIns}
                      variant="secondary"
                      size="default"
                      data-testid="button-set-all-buyins"
                    >
                      Set
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          )}
        </Card>

        {players.length > 0 && (
          <Card>
            <CardContent className="p-0 overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="w-16 font-semibold text-foreground">
                      Hand
                    </TableHead>
                    {players.map((player) => (
                      <TableHead
                        key={player}
                        className="min-w-16 font-semibold text-foreground"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="truncate"
                            data-testid={`text-player-name-${player}`}
                          >
                            {player}
                          </span>
                          {!isCompleted && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6 opacity-60 hover:opacity-100"
                              onClick={() => removePlayer(player)}
                              data-testid={`button-remove-player-${player}`}
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          )}
                        </div>
                      </TableHead>
                    ))}
                    <TableHead className="w-12 font-semibold text-foreground text-right">
                      Balance
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow className="bg-accent/30">
                    <TableCell className="font-medium">Buy-In</TableCell>
                    {players.map((player) => (
                      <TableCell key={player} className="p-1">
                        {isCompleted ? (
                          <div className="text-right px-3 py-2" data-testid={`text-buyin-${player}`}>
                            {buyIns[player] || 0}
                          </div>
                        ) : (
                          <Input
                            type="number"
                            value={buyIns[player] || ""}
                            onChange={(e) => updateBuyIn(player, e.target.value)}
                            placeholder="0"
                            className="text-right h-8 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                            data-testid={`input-buyin-${player}`}
                          />
                        )}
                      </TableCell>
                    ))}
                    <TableCell className="text-right text-muted-foreground">
                      —
                    </TableCell>
                  </TableRow>
                  {hands.map((hand, index) => {
                    const balance = calculateRowBalance(hand);
                    const isHand = hand.type === "hand";
                    return (
                      <TableRow
                        key={hand.id}
                        className={!isHand ? "bg-accent/20" : ""}
                      >
                        <TableCell className="font-medium">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              data-testid={`text-row-label-${index}`}
                              className={!isHand ? "text-muted-foreground" : ""}
                            >
                              {getHandLabel(hand, index)}
                            </span>
                            {!isCompleted && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6 opacity-60 hover:opacity-100"
                                onClick={() => removeHand(hand.id)}
                                data-testid={`button-remove-row-${index}`}
                              >
                                <Trash2 className="w-3 h-3" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                        {players.map((player) => (
                          <TableCell key={player} className="p-1">
                            {isCompleted ? (
                              <div className="text-right px-3 py-2" data-testid={`text-row-${index}-${player}`}>
                                {hand.results[player] || 0}
                              </div>
                            ) : (
                              <Input
                                type="number"
                                value={hand.results[player] || ""}
                                onChange={(e) =>
                                  updateHandResult(hand.id, player, e.target.value)
                                }
                                placeholder="0"
                                className="text-right h-8 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                data-testid={`input-row-${index}-${player}`}
                              />
                            )}
                          </TableCell>
                        ))}
                        <TableCell
                          className={`text-right tabular-nums font-medium ${
                            isHand && balance !== 0
                              ? "text-red-600 dark:text-red-400"
                              : "text-muted-foreground"
                          }`}
                          data-testid={`text-balance-${index}`}
                        >
                          {isHand ? balance.toFixed(2) : "—"}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
                {isCompleted && (
                  <TableFooter>
                    <TableRow className="bg-muted/70 font-semibold">
                      <TableCell>Total Net</TableCell>
                      {players.map((player) => {
                        const total = calculateTotal(player);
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
                            data-testid={`text-total-${player}`}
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
                      {players.map((player) => {
                        const netProfitLoss = calculateNetProfitLoss(player);
                        return (
                          <TableCell
                            key={player}
                            className={`text-right tabular-nums ${
                              netProfitLoss > 0
                                ? "text-green-600 dark:text-green-400"
                                : netProfitLoss < 0
                                  ? "text-red-600 dark:text-red-400"
                                  : ""
                            }`}
                            data-testid={`text-profit-loss-${player}`}
                          >
                            {netProfitLoss >= 0 ? "+" : ""}
                            {netProfitLoss.toFixed(2)}
                          </TableCell>
                        );
                      })}
                      <TableCell className="text-right text-muted-foreground">
                        —
                      </TableCell>
                    </TableRow>
                  </TableFooter>
                )}
              </Table>
            </CardContent>
          </Card>
        )}

        {players.length === 0 && !isCompleted && (
          <Card>
            <CardContent className="py-12 text-center">
              <p
                className="text-muted-foreground"
                data-testid="text-empty-state"
              >
                Add players to start tracking your poker session.
              </p>
            </CardContent>
          </Card>
        )}
      </div>

      {!isCompleted && (
        <div 
          className="fixed bottom-0 left-0 right-0 md:hidden bg-background border-t border-border shadow-lg z-50"
          data-testid="mobile-bottom-nav"
        >
          <div className="flex items-center justify-around h-16 px-2 gap-1">
            <Link href="/">
              <Button 
                variant="ghost" 
                size="icon"
                className="h-11 w-11 flex flex-col gap-0.5"
                data-testid="mobile-button-home"
              >
                <Home className="w-5 h-5" />
                <span className="text-[10px]">Home</span>
              </Button>
            </Link>
            
            <Dialog open={mobilePlayerDialogOpen} onOpenChange={setMobilePlayerDialogOpen}>
              <DialogTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-11 w-11 flex flex-col gap-0.5"
                  data-testid="mobile-button-add-player"
                >
                  <UserPlus className="w-5 h-5" />
                  <span className="text-[10px]">Player</span>
                </Button>
              </DialogTrigger>
              <DialogContent className="w-[90vw] max-w-sm">
                <DialogHeader>
                  <DialogTitle>Add Player</DialogTitle>
                </DialogHeader>
                <div className="flex flex-col gap-4 pt-2">
                  <Input
                    type="text"
                    placeholder="Player Name"
                    value={newPlayerName}
                    onChange={(e) => setNewPlayerName(e.target.value)}
                    onKeyPress={(e) => {
                      if (e.key === "Enter" && newPlayerName.trim()) {
                        addPlayer();
                        setMobilePlayerDialogOpen(false);
                      }
                    }}
                    autoFocus
                    data-testid="mobile-input-player-name"
                  />
                  <Button
                    onClick={() => {
                      addPlayer();
                      setMobilePlayerDialogOpen(false);
                    }}
                    disabled={!newPlayerName.trim()}
                    data-testid="mobile-confirm-add-player"
                  >
                    <UserPlus className="w-4 h-4 mr-2" />
                    Add Player
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
            
            <Button
              onClick={addHand}
              disabled={players.length === 0}
              className="h-14 w-14 rounded-full flex flex-col gap-0.5 -mt-4 shadow-md"
              data-testid="mobile-button-add-hand"
            >
              <Plus className="w-6 h-6" />
              <span className="text-[10px]">Hand</span>
            </Button>
            
            <Button
              variant="ghost"
              size="icon"
              onClick={addTopUp}
              disabled={players.length === 0}
              className="h-11 w-11 flex flex-col gap-0.5"
              data-testid="mobile-button-add-topup"
            >
              <DollarSign className="w-5 h-5" />
              <span className="text-[10px]">Top-up</span>
            </Button>
            
            <Popover open={mobileSavePopoverOpen} onOpenChange={setMobileSavePopoverOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={!canSaveGame || createSessionMutation.isPending || updateSessionMutation.isPending || completeSessionMutation.isPending}
                  className="h-11 w-11 flex flex-col gap-0.5"
                  data-testid="mobile-button-save"
                >
                  <Save className="w-5 h-5" />
                  <span className="text-[10px]">Save</span>
                </Button>
              </PopoverTrigger>
              <PopoverContent 
                side="top" 
                align="end" 
                className="w-48 p-2"
                data-testid="mobile-save-popover"
              >
                <div className="flex flex-col gap-1">
                  <Button
                    variant="ghost"
                    className="w-full justify-start gap-2"
                    onClick={() => {
                      setMobileSavePopoverOpen(false);
                      handleSaveAndPause();
                    }}
                    disabled={createSessionMutation.isPending || updateSessionMutation.isPending}
                    data-testid="mobile-button-pause"
                  >
                    <Pause className="w-4 h-4" />
                    Save & Pause
                  </Button>
                  <Button
                    variant="ghost"
                    className="w-full justify-start gap-2"
                    onClick={() => {
                      setMobileSavePopoverOpen(false);
                      handleComplete();
                    }}
                    disabled={createSessionMutation.isPending || updateSessionMutation.isPending || completeSessionMutation.isPending}
                    data-testid="mobile-button-complete"
                  >
                    <CheckCircle className="w-4 h-4" />
                    Complete Session
                  </Button>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </div>
      )}
    </div>
  );
}
