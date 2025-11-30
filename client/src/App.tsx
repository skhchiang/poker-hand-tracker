import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import PokerLedger from "@/components/PokerLedger";
import History from "@/pages/History";
import GameDetail from "@/pages/GameDetail";

function Router() {
  return (
    <Switch>
      <Route path="/" component={History} />
      <Route path="/new" component={PokerLedger} />
      <Route path="/game/:id" component={GameDetail} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
