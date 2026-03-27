import { PageContainer } from "@/components/layout";
import { useGetBookings, useGetTeams, type BookingStatus } from "@workspace/api-client-react";
import { Card, Badge, Button } from "@/components/ui";
import { Calendar, Users, Plus, Trophy } from "lucide-react";
import { format, parseISO } from "date-fns";
import { Link } from "wouter";

const statusColors: Record<BookingStatus, "default" | "success" | "warning" | "destructive"> = {
  pending: "warning",
  approved: "success",
  rejected: "destructive",
  cancelled: "default"
};

export function UserDashboard() {
  const { data: bookings = [], isLoading: loadingBookings } = useGetBookings();
  const { data: teams = [], isLoading: loadingTeams } = useGetTeams();

  const upcomingBookings = bookings.filter(b => b.status === 'approved' && new Date(b.date) >= new Date()).slice(0, 3);
  const pendingBookings = bookings.filter(b => b.status === 'pending');

  return (
    <PageContainer>
      <div className="mb-10">
        <h1 className="text-3xl font-display font-bold">My Dashboard</h1>
        <p className="text-muted-foreground mt-2">Manage your sports activities and bookings.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Col: Activity Summary & Bookings */}
        <div className="lg:col-span-2 space-y-8">
          
          <section>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2"><Calendar className="w-5 h-5 text-primary"/> Recent Bookings</h2>
              <Link href="/bookings"><Button variant="ghost" size="sm">View all</Button></Link>
            </div>
            
            <div className="space-y-4">
              {bookings.slice(0, 5).map(booking => (
                <Card key={booking.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-l-4" style={{ borderLeftColor: booking.status === 'approved' ? 'var(--color-primary)' : booking.status === 'pending' ? '#eab308' : '#ef4444' }}>
                  <div>
                    <h4 className="font-bold text-lg">{booking.facilityName}</h4>
                    <p className="text-sm text-muted-foreground">
                      {format(parseISO(booking.date), 'EEEE, MMM do yyyy')} • {booking.startTime.substring(0,5)} to {booking.endTime.substring(0,5)}
                    </p>
                  </div>
                  <Badge variant={statusColors[booking.status]} className="capitalize self-start sm:self-auto w-fit">
                    {booking.status}
                  </Badge>
                </Card>
              ))}
              {bookings.length === 0 && !loadingBookings && (
                <Card className="p-8 text-center bg-muted/50 border-dashed">
                  <Calendar className="w-10 h-10 text-muted-foreground mx-auto mb-3 opacity-50" />
                  <p className="text-muted-foreground mb-4">You haven't made any bookings yet.</p>
                  <Link href="/facilities"><Button>Book a Facility</Button></Link>
                </Card>
              )}
            </div>
          </section>

        </div>

        {/* Right Col: Teams & Quick Actions */}
        <div className="space-y-8">
          <Card className="p-6 bg-gradient-to-br from-primary to-primary/80 text-white shadow-lg shadow-primary/20">
            <h3 className="font-bold text-xl mb-2">Ready to play?</h3>
            <p className="text-primary-foreground/80 text-sm mb-6">Find an available court and gather your team.</p>
            <Link href="/facilities"><Button className="w-full bg-white text-primary hover:bg-gray-100">Find Facility</Button></Link>
          </Card>

          <section>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold flex items-center gap-2"><Users className="w-5 h-5 text-primary"/> My Teams</h2>
              <Link href="/teams"><Button variant="ghost" size="sm"><Plus className="w-4 h-4" /></Button></Link>
            </div>
            
            <div className="space-y-3">
              {teams.map(team => (
                <Card key={team.id} className="p-4 flex items-center justify-between hover:border-primary transition-colors cursor-pointer">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                      {team.name.substring(0,2).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="font-semibold leading-none">{team.name}</h4>
                      <p className="text-xs text-muted-foreground mt-1">{team.sport}</p>
                    </div>
                  </div>
                  <Badge variant="outline">{team.memberCount} members</Badge>
                </Card>
              ))}
              {teams.length === 0 && !loadingTeams && (
                <div className="text-center py-6 text-sm text-muted-foreground border rounded-xl border-dashed">
                  No teams yet. <Link href="/teams" className="text-primary hover:underline">Create one</Link>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </PageContainer>
  );
}

export function BookingsList() {
  const { data: bookings = [], isLoading } = useGetBookings();

  return (
    <PageContainer>
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-display font-bold">My Bookings</h1>
          <p className="text-muted-foreground mt-2">History of all your facility reservations.</p>
        </div>
        <Link href="/facilities"><Button><Plus className="w-4 h-4 mr-2"/> New Booking</Button></Link>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted text-muted-foreground uppercase text-xs">
              <tr>
                <th className="px-6 py-4 font-semibold">Facility</th>
                <th className="px-6 py-4 font-semibold">Date</th>
                <th className="px-6 py-4 font-semibold">Time</th>
                <th className="px-6 py-4 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((booking) => (
                <tr key={booking.id} className="border-b last:border-0 hover:bg-muted/50 transition-colors">
                  <td className="px-6 py-4 font-medium text-foreground">{booking.facilityName}</td>
                  <td className="px-6 py-4">{format(parseISO(booking.date), 'MMM do, yyyy')}</td>
                  <td className="px-6 py-4">{booking.startTime.substring(0,5)} - {booking.endTime.substring(0,5)}</td>
                  <td className="px-6 py-4">
                    <Badge variant={statusColors[booking.status]} className="capitalize">{booking.status}</Badge>
                  </td>
                </tr>
              ))}
              {bookings.length === 0 && (
                <tr><td colSpan={4} className="px-6 py-12 text-center text-muted-foreground">No bookings found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </PageContainer>
  )
}
