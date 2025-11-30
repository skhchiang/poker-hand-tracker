import { useState, useCallback, useMemo } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableFooter,
} from "@/components/ui/table";
import { Plus, UserPlus, Trash2, DollarSign, History } from "lucide-react";
import SaveGameDialog from "@/components/SaveGameDialog";
import type { HandData, GameState } from "@shared/schema";

export default function PokerLedger() {
  const [players, setPlayers] = useState<string[]>([]);
  const [hands, setHands] = useState<HandData[]>([]);
  const [buyIns, setBuyIns] = useState<Record<string, number>>({});
  const [newPlayerName, setNewPlayerName] = useState("");
  const [universalBuyIn, setUniversalBuyIn] = useState("");
  const [sessionStartTime] = useState<Date>(new Date());

  const addPlayer = useCallback(() => {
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
  }, [newPlayerName, players]);

  const removePlayer = useCallback((playerName: string) => {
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
  }, []);

  const addHand = useCallback(() => {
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
  }, [players]);

  const addTopUp = useCallback(() => {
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
  }, [players]);

  const removeHand = useCallback((handId: string) => {
    setHands((prev) => prev.filter((h) => h.id !== handId));
  }, []);

  const updateBuyIn = useCallback((player: string, value: string) => {
    const numValue = value === "" ? 0 : parseFloat(value) || 0;
    setBuyIns((prev) => ({ ...prev, [player]: numValue }));
  }, []);

  const setAllBuyIns = useCallback(() => {
    const numValue = universalBuyIn === "" ? 0 : parseFloat(universalBuyIn) || 0;
    setBuyIns((prev) => {
      const newBuyIns = { ...prev };
      players.forEach((player) => {
        newBuyIns[player] = numValue;
      });
      return newBuyIns;
    });
  }, [universalBuyIn, players]);

  const updateHandResult = useCallback(
    (handId: string, player: string, value: string) => {
      const numValue = value === "" ? 0 : parseFloat(value) || 0;
      setHands((prev) =>
        prev.map((hand) =>
          hand.id === handId
            ? { ...hand, results: { ...hand.results, [player]: numValue } }
            : hand
        )
      );
    },
    []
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

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <Card>
          <CardHeader className="pb-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <CardTitle className="text-xl md:text-2xl font-semibold">
                  Poker Hand Tracker
                </CardTitle>
                <p
                  className="text-sm text-muted-foreground"
                  data-testid="text-session-timestamp"
                >
                  Game Session: {formatTimestamp(sessionStartTime)}
                </p>
              </div>
              <div className="flex gap-2">
                <SaveGameDialog gameState={gameState} disabled={!canSaveGame} />
                <Link href="/history">
                  <Button variant="outline" data-testid="button-view-history">
                    <History className="w-4 h-4 mr-2" />
                    History
                  </Button>
                </Link>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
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

            {players.length > 0 && (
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
        </Card>

        {players.length > 0 && (
          <Card>
            <CardContent className="p-0 overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="w-32 font-semibold text-foreground">
                      Hand
                    </TableHead>
                    {players.map((player) => (
                      <TableHead
                        key={player}
                        className="min-w-32 font-semibold text-foreground"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="truncate"
                            data-testid={`text-player-name-${player}`}
                          >
                            {player}
                          </span>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 opacity-60 hover:opacity-100"
                            onClick={() => removePlayer(player)}
                            data-testid={`button-remove-player-${player}`}
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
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
                    {players.map((player) => (
                      <TableCell key={player} className="p-1">
                        <Input
                          type="number"
                          value={buyIns[player] || ""}
                          onChange={(e) => updateBuyIn(player, e.target.value)}
                          placeholder="0"
                          className="text-right h-8 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          data-testid={`input-buyin-${player}`}
                        />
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
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6 opacity-60 hover:opacity-100"
                              onClick={() => removeHand(hand.id)}
                              data-testid={`button-remove-row-${index}`}
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        </TableCell>
                        {players.map((player) => (
                          <TableCell key={player} className="p-1">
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
              </Table>
            </CardContent>
          </Card>
        )}

        {players.length === 0 && (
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
    </div>
  );
}
