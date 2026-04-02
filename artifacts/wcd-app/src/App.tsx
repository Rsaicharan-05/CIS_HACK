import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

import AppLayout from "@/components/layout";
import Dashboard from "@/pages/dashboard";
import SitesList from "@/pages/sites";
import SiteForm from "@/pages/site-new";
import SiteDetail from "@/pages/site-detail";
import SiteHistory from "@/pages/site-history";
import DiffViewer from "@/pages/diff-viewer";
import Settings from "@/pages/settings";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();

function Router() {
  return (
    <AppLayout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/sites" component={SitesList} />
        <Route path="/sites/new" component={SiteForm} />
        <Route path="/sites/:id" component={SiteDetail} />
        <Route path="/sites/:id/history" component={SiteHistory} />
        <Route path="/diff/:snapshotId" component={DiffViewer} />
        <Route path="/settings" component={Settings} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
