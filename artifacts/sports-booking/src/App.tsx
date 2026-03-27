import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

// Import fetch interceptor to handle Auth globally
import "@/lib/fetch-interceptor";

// Import Pages
import { Home } from "@/pages/home";
import { Login, Register } from "@/pages/auth";
import { FacilitiesList, FacilityDetail } from "@/pages/facilities";
import { TournamentsList, TournamentDetail } from "@/pages/tournaments";
import { UserDashboard, BookingsList } from "@/pages/dashboard";
import { TeamsList } from "@/pages/teams";
import { AdminDashboard, AdminBookings, AdminFacilities, AdminTournaments } from "@/pages/admin";

import { useAuth } from "@/hooks/use-auth";

const queryClient = new QueryClient();

// Route Guards
function ProtectedRoute({ component: Component, adminOnly = false }: { component: any, adminOnly?: boolean }) {
  const { isAuthenticated, isAdmin, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  if (isLoading) return <div className="min-h-screen flex items-center justify-center">Loading session...</div>;
  
  if (!isAuthenticated) {
    setLocation("/login");
    return null;
  }

  if (adminOnly && !isAdmin) {
    setLocation("/dashboard");
    return null;
  }

  return <Component />;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      <Route path="/facilities" component={FacilitiesList} />
      <Route path="/facilities/:id" component={FacilityDetail} />
      <Route path="/tournaments" component={TournamentsList} />
      <Route path="/tournaments/:id" component={TournamentDetail} />
      
      {/* Protected User Routes */}
      <Route path="/dashboard"><ProtectedRoute component={UserDashboard} /></Route>
      <Route path="/bookings"><ProtectedRoute component={BookingsList} /></Route>
      <Route path="/teams"><ProtectedRoute component={TeamsList} /></Route>

      {/* Admin Routes */}
      <Route path="/admin"><ProtectedRoute component={AdminDashboard} adminOnly /></Route>
      <Route path="/admin/bookings"><ProtectedRoute component={AdminBookings} adminOnly /></Route>
      <Route path="/admin/facilities"><ProtectedRoute component={AdminFacilities} adminOnly /></Route>
      <Route path="/admin/tournaments"><ProtectedRoute component={AdminTournaments} adminOnly /></Route>
      <Route path="/admin/users"><ProtectedRoute component={() => <div>User management coming soon</div>} adminOnly /></Route>

      <Route component={NotFound} />
    </Switch>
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
