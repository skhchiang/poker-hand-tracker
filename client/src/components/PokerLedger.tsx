import { useState, useCallback } from "react";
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
import { Plus, UserPlus, Trash2 } from "lucide-react";

interface HandData {
  id: string;
  results: Record<string, number>;
}

export default function PokerLedger() {
  const [players, setPlayers] = useState<string[]>([]);
  const [hands, setHands] = useState<HandData[]>([]);
  const [buyIns, setBuyIns] = useState<Record<string, number>>({});
  const [newPlayerName, setNewPlayerName] = useState("");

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

  const removeHand = useCallback((handId: string) => {
    setHands((prev) => prev.filter((h) => h.id !== handId));
  }, []);

  const updateBuyIn = useCallback((player: string, value: string) => {
    const numValue = value === "" ? 0 : parseFloat(value) || 0;
    setBuyIns((prev) => ({ ...prev, [player]: numValue }));
  }, []);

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

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      addPlayer();
    }
  };

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-xl md:text-2xl font-semibold">
              Poker Hand Tracker
            </CardTitle>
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
              <Button
                onClick={addHand}
                disabled={players.length === 0}
                variant="secondary"
                data-testid="button-add-hand"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Hand
              </Button>
            </div>
          </CardContent>
        </Card>

        {players.length > 0 && (
          <Card>
            <CardContent className="p-0 overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="w-24 font-semibold text-foreground">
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
                  </TableRow>
                  {hands.map((hand, index) => (
                    <TableRow key={hand.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center justify-between gap-2">
                          <span data-testid={`text-hand-number-${index + 1}`}>
                            Hand {index + 1}
                          </span>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 opacity-60 hover:opacity-100"
                            onClick={() => removeHand(hand.id)}
                            data-testid={`button-remove-hand-${index + 1}`}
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
                            data-testid={`input-hand-${index + 1}-${player}`}
                          />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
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
