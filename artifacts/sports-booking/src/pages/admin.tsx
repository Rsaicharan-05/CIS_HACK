import { useState } from "react";
import { AdminSidebar } from "@/components/layout";
import { Card, Badge, Button, Input, Label } from "@/components/ui";
import { 
  useGetBookings, useApproveBooking, useRejectBooking,
  useGetFacilities, useCreateFacility,
  useGetTournaments, useCreateTournament, useGenerateFixtures,
  useGetUsers, useUpdateUserRole
} from "@workspace/api-client-react";
import { format, parseISO } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/lib/utils";
import { Check, X, MapPin, Users, CalendarDays, Activity } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

export function AdminDashboard() {
  const { data: bookings = [] } = useGetBookings();
  const { data: facilities = [] } = useGetFacilities();
  const { data: tournaments = [] } = useGetTournaments();
  const { data: users = [] } = useGetUsers();

  const pendingCount = bookings.filter(b => b.status === 'pending').length;
  
  // Dummy data for chart
  const chartData = [
    { name: 'Mon', bookings: 4 },
    { name: 'Tue', bookings: 7 },
    { name: 'Wed', bookings: 5 },
    { name: 'Thu', bookings: 12 },
    { name: 'Fri', bookings: 8 },
    { name: 'Sat', bookings: 15 },
    { name: 'Sun', bookings: 10 },
  ];

  return (
    <AdminSidebar>
      <div className="p-8 flex-1 overflow-y-auto">
        <h1 className="text-3xl font-display font-bold mb-8">Platform Overview</h1>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="p-6 border-l-4 border-l-blue-500">
            <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">Total Users</p>
            <div className="text-3xl font-bold flex items-center gap-3">
              <Users className="w-8 h-8 text-blue-500 opacity-20" /> {users.length}
            </div>
          </Card>
          <Card className="p-6 border-l-4 border-l-green-500">
            <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">Facilities</p>
            <div className="text-3xl font-bold flex items-center gap-3">
              <MapPin className="w-8 h-8 text-green-500 opacity-20" /> {facilities.length}
            </div>
          </Card>
          <Card className="p-6 border-l-4 border-l-yellow-500 relative overflow-hidden">
            {pendingCount > 0 && <span className="absolute top-4 right-4 flex h-3 w-3"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-yellow-400 opacity-75"></span><span className="relative inline-flex rounded-full h-3 w-3 bg-yellow-500"></span></span>}
            <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">Pending Bookings</p>
            <div className="text-3xl font-bold flex items-center gap-3">
              <CalendarDays className="w-8 h-8 text-yellow-500 opacity-20" /> {pendingCount}
            </div>
          </Card>
          <Card className="p-6 border-l-4 border-l-purple-500">
            <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">Active Tourneys</p>
            <div className="text-3xl font-bold flex items-center gap-3">
              <Activity className="w-8 h-8 text-purple-500 opacity-20" /> 
              {tournaments.filter(t => t.status !== 'completed').length}
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <Card className="lg:col-span-2 p-6">
            <h3 className="font-bold text-lg mb-6">Weekly Booking Activity</h3>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `${value}`} />
                  <Tooltip cursor={{fill: 'rgba(0,0,0,0.05)'}} contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}/>
                  <Bar dataKey="bookings" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
          
          <Card className="p-0 overflow-hidden flex flex-col">
            <div className="p-6 border-b bg-gray-50/50">
              <h3 className="font-bold text-lg">Action Needed</h3>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {bookings.filter(b => b.status === 'pending').slice(0, 5).map(b => (
                <div key={b.id} className="p-3 bg-white border rounded-xl shadow-sm">
                  <div className="text-sm font-semibold mb-1 truncate">{b.facilityName}</div>
                  <div className="text-xs text-muted-foreground">{format(parseISO(b.date), 'MMM do')} • {b.userName}</div>
                </div>
              ))}
              {pendingCount === 0 && (
                <div className="text-center py-10 text-muted-foreground text-sm">All caught up!</div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </AdminSidebar>
  );
}

export function AdminBookings() {
  const { data: bookings = [], refetch } = useGetBookings();
  const approveMut = useApproveBooking();
  const rejectMut = useRejectBooking();
  const { toast } = useToast();

  const handleAction = (id: number, action: 'approve' | 'reject') => {
    const mut = action === 'approve' ? approveMut : rejectMut;
    mut.mutate({ id }, {
      onSuccess: () => { toast({ title: `Booking ${action}d` }); refetch(); }
    });
  }

  return (
    <AdminSidebar>
      <div className="p-8 flex-1 overflow-y-auto">
        <h1 className="text-3xl font-display font-bold mb-8">Manage Bookings</h1>
        <Card className="overflow-hidden">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#0B1120] text-white uppercase text-xs">
              <tr>
                <th className="px-6 py-4">User</th>
                <th className="px-6 py-4">Facility</th>
                <th className="px-6 py-4">Date/Time</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {bookings.sort((a,b) => b.id - a.id).map(b => (
                <tr key={b.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 font-medium">{b.userName} <br/><span className="text-xs font-normal text-muted-foreground">{b.userEmail}</span></td>
                  <td className="px-6 py-4">{b.facilityName}</td>
                  <td className="px-6 py-4">{format(parseISO(b.date), 'MMM do, yyyy')} <br/><span className="text-xs text-muted-foreground">{b.startTime.substring(0,5)} - {b.endTime.substring(0,5)}</span></td>
                  <td className="px-6 py-4">
                    <Badge variant={b.status === 'approved' ? 'success' : b.status === 'pending' ? 'warning' : 'destructive'} className="capitalize">{b.status}</Badge>
                  </td>
                  <td className="px-6 py-4 text-right">
                    {b.status === 'pending' && (
                      <div className="flex justify-end gap-2">
                        <Button size="icon" variant="outline" className="w-8 h-8 text-green-600 hover:bg-green-50 hover:text-green-700 border-green-200" onClick={() => handleAction(b.id, 'approve')}><Check className="w-4 h-4" /></Button>
                        <Button size="icon" variant="outline" className="w-8 h-8 text-red-600 hover:bg-red-50 hover:text-red-700 border-red-200" onClick={() => handleAction(b.id, 'reject')}><X className="w-4 h-4" /></Button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </AdminSidebar>
  )
}

export function AdminFacilities() {
  const { data: facilities = [], refetch } = useGetFacilities();
  const createMut = useCreateFacility();
  const { toast } = useToast();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', type: 'Court', location: '', capacity: 10, pricePerHour: 50, description: '' });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMut.mutate({ data: { ...form, capacity: Number(form.capacity), pricePerHour: Number(form.pricePerHour) } }, {
      onSuccess: () => { toast({ title: "Facility added" }); setShowAdd(false); refetch(); }
    });
  }

  return (
    <AdminSidebar>
      <div className="p-8 flex-1 overflow-y-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-display font-bold">Facilities</h1>
          <Button onClick={() => setShowAdd(!showAdd)}>{showAdd ? "Cancel" : "Add Facility"}</Button>
        </div>

        {showAdd && (
          <Card className="p-6 mb-8 bg-gray-50 border-gray-200">
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div><Label>Name</Label><Input value={form.name} onChange={e=>setForm({...form, name: e.target.value})} required className="bg-white" /></div>
              <div><Label>Type</Label><Input value={form.type} onChange={e=>setForm({...form, type: e.target.value})} required className="bg-white" placeholder="e.g. Court, Field" /></div>
              <div><Label>Location</Label><Input value={form.location} onChange={e=>setForm({...form, location: e.target.value})} required className="bg-white" /></div>
              <div><Label>Capacity</Label><Input type="number" value={form.capacity} onChange={e=>setForm({...form, capacity: parseInt(e.target.value)})} required className="bg-white" /></div>
              <div><Label>Price/Hour ($)</Label><Input type="number" value={form.pricePerHour} onChange={e=>setForm({...form, pricePerHour: parseInt(e.target.value)})} required className="bg-white" /></div>
              <div className="md:col-span-2"><Label>Description</Label><Input value={form.description} onChange={e=>setForm({...form, description: e.target.value})} required className="bg-white" /></div>
              <div className="md:col-span-2 flex justify-end"><Button type="submit" isLoading={createMut.isPending}>Save Facility</Button></div>
            </form>
          </Card>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-4 gap-6">
          {facilities.map(f => (
            <Card key={f.id} className="p-5 flex flex-col">
              <div className="flex justify-between items-start mb-2">
                <Badge variant={f.isActive ? "success" : "outline"}>{f.isActive ? "Active" : "Inactive"}</Badge>
                <span className="font-bold text-primary">{formatCurrency(f.pricePerHour)}</span>
              </div>
              <h3 className="font-bold text-lg leading-tight mb-1">{f.name}</h3>
              <p className="text-xs text-muted-foreground mb-4">{f.type} • {f.location}</p>
              <div className="mt-auto pt-4 border-t flex justify-between items-center text-sm">
                <span><Users className="inline w-4 h-4 mr-1"/>{f.capacity}</span>
                <Button variant="ghost" size="sm" className="h-8 text-primary">Edit</Button>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </AdminSidebar>
  );
}

export function AdminTournaments() {
  const { data: tournaments = [], refetch } = useGetTournaments();
  const createMut = useCreateTournament();
  const genFixMut = useGenerateFixtures();
  const { toast } = useToast();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', sport: 'Basketball', description: '', startDate: '', endDate: '', maxTeams: 8 });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMut.mutate({ data: { ...form, maxTeams: Number(form.maxTeams) } }, {
      onSuccess: () => { toast({ title: "Tournament created" }); setShowAdd(false); refetch(); }
    });
  }

  const handleGenFixtures = (id: number) => {
    genFixMut.mutate({ id }, {
      onSuccess: () => { toast({ title: "Fixtures generated!" }); },
      onError: (err: any) => { toast({ variant: "destructive", title: "Error", description: err.data?.error || "Failed to generate" }) }
    })
  }

  return (
    <AdminSidebar>
      <div className="p-8 flex-1 overflow-y-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-display font-bold">Tournaments</h1>
          <Button onClick={() => setShowAdd(!showAdd)}>{showAdd ? "Cancel" : "Create Tournament"}</Button>
        </div>

        {showAdd && (
          <Card className="p-6 mb-8 bg-gray-50 border-gray-200">
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div><Label>Name</Label><Input value={form.name} onChange={e=>setForm({...form, name: e.target.value})} required className="bg-white"/></div>
              <div><Label>Sport</Label><Input value={form.sport} onChange={e=>setForm({...form, sport: e.target.value})} required className="bg-white"/></div>
              <div><Label>Start Date</Label><Input type="date" value={form.startDate} onChange={e=>setForm({...form, startDate: e.target.value})} required className="bg-white"/></div>
              <div><Label>End Date</Label><Input type="date" value={form.endDate} onChange={e=>setForm({...form, endDate: e.target.value})} required className="bg-white"/></div>
              <div><Label>Max Teams</Label><Input type="number" value={form.maxTeams} onChange={e=>setForm({...form, maxTeams: parseInt(e.target.value)})} required className="bg-white"/></div>
              <div className="md:col-span-2"><Label>Description</Label><Input value={form.description} onChange={e=>setForm({...form, description: e.target.value})} required className="bg-white"/></div>
              <div className="md:col-span-2 flex justify-end"><Button type="submit" isLoading={createMut.isPending}>Create</Button></div>
            </form>
          </Card>
        )}

        <Card className="overflow-hidden">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#0B1120] text-white uppercase text-xs">
              <tr>
                <th className="px-6 py-4">Name</th>
                <th className="px-6 py-4">Sport</th>
                <th className="px-6 py-4">Dates</th>
                <th className="px-6 py-4">Teams</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {tournaments.map(t => (
                <tr key={t.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 font-bold">{t.name}</td>
                  <td className="px-6 py-4">{t.sport}</td>
                  <td className="px-6 py-4">{t.startDate} to {t.endDate}</td>
                  <td className="px-6 py-4">{t.teamCount}/{t.maxTeams}</td>
                  <td className="px-6 py-4"><Badge variant="outline" className="uppercase text-[10px]">{t.status.replace('_',' ')}</Badge></td>
                  <td className="px-6 py-4 text-right">
                    <Button size="sm" variant="secondary" onClick={() => handleGenFixtures(t.id)} disabled={genFixMut.isPending && genFixMut.variables?.id === t.id}>Gen Fixtures</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </AdminSidebar>
  );
}
