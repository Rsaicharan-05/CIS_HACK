import { Link } from "wouter";
import { PageContainer } from "@/components/layout";
import { Button, Card } from "@/components/ui";
import { useGetFacilities, useGetTournaments } from "@workspace/api-client-react";
import { MapPin, Trophy, Calendar, ArrowRight, Users } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { motion } from "framer-motion";

export function Home() {
  const { data: facilities = [] } = useGetFacilities();
  const { data: tournaments = [] } = useGetTournaments();

  const featuredFacilities = facilities.slice(0, 3);
  const activeTournaments = tournaments.filter(t => t.status !== 'completed').slice(0, 3);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <nav className="absolute top-0 w-full z-50 p-6 flex justify-between items-center text-white">
        <div className="flex items-center gap-2 font-display font-bold text-2xl">
          <Trophy className="text-primary w-8 h-8" />
          <span>Collegiate<span className="text-primary">Sports</span></span>
        </div>
        <div className="flex gap-4">
          <Link href="/login"><Button variant="ghost" className="text-white hover:bg-white/20">Login</Button></Link>
          <Link href="/register"><Button className="bg-white text-black hover:bg-gray-100">Sign Up</Button></Link>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="relative h-[80vh] min-h-[600px] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 bg-black">
          <img 
            src={`${import.meta.env.BASE_URL}images/hero-sports.png`} 
            alt="Hero sports background" 
            className="w-full h-full object-cover opacity-60"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/20 to-transparent" />
        </div>
        
        <div className="relative z-10 text-center max-w-4xl px-4 animate-fade-in-up">
          <Badge variant="outline" className="text-primary border-primary mb-6 backdrop-blur-sm bg-black/20">Now accepting Fall 2025 Bookings</Badge>
          <h1 className="text-5xl md:text-7xl font-display font-bold text-white mb-6 leading-tight">
            Elevate Your Game on <br/>Premium Facilities
          </h1>
          <p className="text-lg md:text-xl text-gray-300 mb-10 max-w-2xl mx-auto">
            Book professional-grade courts, join competitive college tournaments, and manage your teams all in one place.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/facilities">
              <Button size="lg" className="w-full sm:w-auto h-14 text-lg px-8">Book a Facility <ArrowRight className="ml-2" /></Button>
            </Link>
            <Link href="/tournaments">
              <Button size="lg" variant="outline" className="w-full sm:w-auto h-14 text-lg px-8 text-white border-white/30 hover:bg-white/10 backdrop-blur-sm">View Tournaments</Button>
            </Link>
          </div>
        </div>
      </div>

      <PageContainer className="py-20">
        {/* Featured Facilities */}
        <div className="mb-24">
          <div className="flex justify-between items-end mb-10">
            <div>
              <h2 className="text-3xl font-display font-bold text-foreground">Featured Facilities</h2>
              <p className="text-muted-foreground mt-2">Book your next practice session</p>
            </div>
            <Link href="/facilities">
              <Button variant="ghost" className="hidden sm:flex">View all facilities <ArrowRight className="w-4 h-4 ml-2" /></Button>
            </Link>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {featuredFacilities.map((facility, i) => (
              <motion.div key={facility.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
                <Link href={`/facilities/${facility.id}`}>
                  <Card className="group cursor-pointer hover:-translate-y-1 hover:shadow-xl border-border/50">
                    <div className="aspect-[4/3] bg-muted relative overflow-hidden">
                      {facility.imageUrl ? (
                        <img src={facility.imageUrl} alt={facility.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                      ) : (
                        <img src={`${import.meta.env.BASE_URL}images/placeholder-facility.png`} alt="placeholder" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                      )}
                      <div className="absolute top-4 right-4 bg-background/90 backdrop-blur-sm px-3 py-1 rounded-full text-sm font-semibold">
                        {formatCurrency(facility.pricePerHour)}/hr
                      </div>
                    </div>
                    <div className="p-6">
                      <div className="flex items-center gap-2 text-xs text-primary font-semibold tracking-wider uppercase mb-2">
                        <Trophy className="w-3 h-3" /> {facility.type}
                      </div>
                      <h3 className="text-xl font-bold mb-2 group-hover:text-primary transition-colors">{facility.name}</h3>
                      <div className="flex items-center text-sm text-muted-foreground gap-4">
                        <span className="flex items-center gap-1"><MapPin className="w-4 h-4" /> {facility.location}</span>
                        <span className="flex items-center gap-1"><Users className="w-4 h-4" /> {facility.capacity} max</span>
                      </div>
                    </div>
                  </Card>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Active Tournaments */}
        <div>
          <div className="flex justify-between items-end mb-10">
            <div>
              <h2 className="text-3xl font-display font-bold text-foreground">Upcoming Tournaments</h2>
              <p className="text-muted-foreground mt-2">Form a team and compete for glory</p>
            </div>
            <Link href="/tournaments">
              <Button variant="ghost" className="hidden sm:flex">Explore tournaments <ArrowRight className="w-4 h-4 ml-2" /></Button>
            </Link>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeTournaments.map(tournament => (
              <Card key={tournament.id} className="p-6 border-l-4 border-l-accent hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start mb-4">
                  <Badge variant="outline" className="border-accent text-accent-foreground bg-accent/10">{tournament.status.replace('_', ' ')}</Badge>
                  <span className="text-xs text-muted-foreground flex items-center gap-1"><Calendar className="w-3 h-3"/> {new Date(tournament.startDate).toLocaleDateString()}</span>
                </div>
                <h3 className="text-xl font-bold mb-1">{tournament.name}</h3>
                <p className="text-sm text-muted-foreground mb-6 line-clamp-2">{tournament.description}</p>
                <div className="flex items-center justify-between mt-auto">
                  <div className="text-sm font-medium">
                    <span className="text-primary">{tournament.teamCount}</span> / {tournament.maxTeams} Teams
                  </div>
                  <Link href={`/tournaments/${tournament.id}`}>
                    <Button size="sm" variant="secondary">Details</Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </PageContainer>
    </div>
  );
}

// Simple Badge component specifically for this file to avoid import loops
function Badge({ children, variant = "default", className }: { children: React.ReactNode, variant?: string, className?: string }) {
  return <span className={`px-2 py-1 rounded-full text-xs font-semibold ${className}`}>{children}</span>
}
