import { useState } from "react";
import { Link, useParams, useLocation } from "wouter";
import { PageContainer } from "@/components/layout";
import { Card, Button, Badge, Input, Label } from "@/components/ui";
import { useGetFacilities, useGetFacility, useGetFacilityAvailability, useCreateBooking } from "@workspace/api-client-react";
import { formatCurrency, cn } from "@/lib/utils";
import { MapPin, Users, Info, CalendarDays, Loader2 } from "lucide-react";
import { format, addDays, isBefore, startOfToday, parseISO } from "date-fns";
import { useToast } from "@/hooks/use-toast";

export function FacilitiesList() {
  const { data: facilities = [], isLoading } = useGetFacilities();
  const [search, setSearch] = useState("");

  const filtered = facilities.filter(f => f.name.toLowerCase().includes(search.toLowerCase()) || f.type.toLowerCase().includes(search.toLowerCase()));

  return (
    <PageContainer>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-4xl font-display font-bold">Sports Facilities</h1>
          <p className="text-muted-foreground mt-2">Find and book the perfect venue for your next game.</p>
        </div>
        <div className="w-full md:w-72">
          <Input 
            placeholder="Search facilities..." 
            value={search} 
            onChange={(e) => setSearch(e.target.value)}
            className="bg-white"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {filtered.map(facility => (
            <Link key={facility.id} href={`/facilities/${facility.id}`}>
              <Card className="h-full flex flex-col group cursor-pointer hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden">
                <div className="h-48 bg-muted relative">
                  {facility.imageUrl ? (
                    <img src={facility.imageUrl} alt={facility.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  ) : (
                    <img src={`${import.meta.env.BASE_URL}images/placeholder-facility.png`} alt="placeholder" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4 flex justify-between items-end text-white">
                    <Badge variant="outline" className="border-white/50 text-white backdrop-blur-md bg-black/20">{facility.type}</Badge>
                    <span className="font-bold text-lg">{formatCurrency(facility.pricePerHour)}/hr</span>
                  </div>
                </div>
                <div className="p-6 flex-1 flex flex-col">
                  <h3 className="text-xl font-bold mb-2 text-foreground group-hover:text-primary transition-colors">{facility.name}</h3>
                  <div className="flex flex-col gap-2 text-sm text-muted-foreground mb-4">
                    <span className="flex items-center gap-2"><MapPin className="w-4 h-4" /> {facility.location}</span>
                    <span className="flex items-center gap-2"><Users className="w-4 h-4" /> Max {facility.capacity} people</span>
                  </div>
                  <Button variant="secondary" className="w-full mt-auto group-hover:bg-primary group-hover:text-white transition-colors">View Details</Button>
                </div>
              </Card>
            </Link>
          ))}
          {filtered.length === 0 && (
            <div className="col-span-full text-center py-20 text-muted-foreground bg-gray-50 rounded-2xl border border-dashed border-gray-200">
              No facilities found matching your search.
            </div>
          )}
        </div>
      )}
    </PageContainer>
  );
}

export function FacilityDetail() {
  const params = useParams();
  const id = parseInt(params.id || "0");
  const { data: facility, isLoading: isLoadingFacility } = useGetFacility(id);
  
  // Calendar State
  const [selectedDate, setSelectedDate] = useState<Date>(startOfToday());
  const dateStr = format(selectedDate, 'yyyy-MM-dd');
  
  const { data: availability = [], isLoading: isLoadingSlots, refetch } = useGetFacilityAvailability(id, { date: dateStr });
  const bookMutation = useCreateBooking();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const handleBookSlot = (startTime: string, endTime: string) => {
    if (!localStorage.getItem("auth_token")) {
      toast({ title: "Authentication required", description: "Please log in to book a facility.", variant: "destructive" });
      setLocation("/login");
      return;
    }

    if (window.confirm(`Book ${facility?.name} on ${format(selectedDate, 'MMM do')} from ${startTime} to ${endTime}?`)) {
      bookMutation.mutate(
        { data: { facilityId: id, date: dateStr, startTime, endTime, purpose: "General Practice" } },
        {
          onSuccess: () => {
            toast({ title: "Booking requested!", description: "Your booking is pending admin approval." });
            refetch(); // refresh slots
          },
          onError: (err: any) => {
            toast({ variant: "destructive", title: "Booking failed", description: err.data?.error || "Slot may already be taken." });
          }
        }
      );
    }
  };

  // Generate next 7 days for the date picker
  const dates = Array.from({ length: 7 }).map((_, i) => addDays(startOfToday(), i));

  if (isLoadingFacility) return <PageContainer><div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div></PageContainer>;
  if (!facility) return <PageContainer><div>Facility not found</div></PageContainer>;

  return (
    <PageContainer>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Details */}
        <div className="lg:col-span-1 space-y-6">
          <div className="rounded-2xl overflow-hidden aspect-video relative">
            {facility.imageUrl ? (
              <img src={facility.imageUrl} alt={facility.name} className="w-full h-full object-cover" />
            ) : (
              <img src={`${import.meta.env.BASE_URL}images/placeholder-facility.png`} alt="placeholder" className="w-full h-full object-cover" />
            )}
          </div>
          
          <div>
            <Badge variant="outline" className="mb-3">{facility.type}</Badge>
            <h1 className="text-3xl font-display font-bold mb-2">{facility.name}</h1>
            <p className="text-2xl text-primary font-bold mb-6">{formatCurrency(facility.pricePerHour)}<span className="text-sm text-muted-foreground font-normal">/hour</span></p>
            
            <div className="space-y-4 bg-white p-6 rounded-2xl border border-border/50">
              <div className="flex gap-3 text-muted-foreground">
                <MapPin className="w-5 h-5 text-foreground" />
                <span>{facility.location}</span>
              </div>
              <div className="flex gap-3 text-muted-foreground">
                <Users className="w-5 h-5 text-foreground" />
                <span>Capacity: {facility.capacity} people</span>
              </div>
              <div className="flex gap-3 text-muted-foreground">
                <Info className="w-5 h-5 text-foreground shrink-0" />
                <p className="text-sm leading-relaxed">{facility.description}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Booking Calendar */}
        <div className="lg:col-span-2">
          <Card className="p-6 md:p-8">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl font-display font-bold flex items-center gap-2">
                <CalendarDays className="w-6 h-6 text-primary" /> Select a Time
              </h2>
            </div>

            {/* Date Picker */}
            <div className="flex gap-2 overflow-x-auto pb-4 mb-6 no-scrollbar">
              {dates.map((date, i) => {
                const isSelected = format(date, 'yyyy-MM-dd') === dateStr;
                return (
                  <button
                    key={i}
                    onClick={() => setSelectedDate(date)}
                    className={cn(
                      "flex flex-col items-center justify-center min-w-[80px] p-3 rounded-xl border-2 transition-all",
                      isSelected ? "border-primary bg-primary/5 text-primary" : "border-transparent bg-muted hover:bg-muted/80 text-muted-foreground"
                    )}
                  >
                    <span className="text-xs uppercase font-semibold">{format(date, 'EEE')}</span>
                    <span className="text-xl font-bold">{format(date, 'd')}</span>
                  </button>
                );
              })}
            </div>

            {/* Time Slots Grid */}
            <div className="relative min-h-[300px]">
              {isLoadingSlots || bookMutation.isPending ? (
                <div className="absolute inset-0 bg-white/50 backdrop-blur-sm z-10 flex items-center justify-center rounded-xl">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
              ) : null}

              {availability.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground bg-gray-50 rounded-xl border border-dashed border-gray-200">
                  No slots available for this date.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {availability.map((slot, idx) => {
                    // Check if slot is in the past (only relevant for today)
                    const slotStart = parseISO(`${dateStr}T${slot.startTime}`);
                    const isPast = isBefore(slotStart, new Date());
                    const isDisabled = slot.isBooked || isPast;

                    return (
                      <button
                        key={idx}
                        disabled={isDisabled}
                        onClick={() => handleBookSlot(slot.startTime, slot.endTime)}
                        className={cn(
                          "px-4 py-3 rounded-xl text-sm font-semibold border-2 transition-all flex flex-col items-center gap-1",
                          isDisabled 
                            ? "bg-gray-100 border-gray-100 text-gray-400 cursor-not-allowed" 
                            : "bg-white border-input hover:border-primary hover:text-primary hover:shadow-md active:scale-95 text-foreground"
                        )}
                      >
                        <span>{slot.startTime.substring(0, 5)} - {slot.endTime.substring(0, 5)}</span>
                        {slot.isBooked && <span className="text-[10px] uppercase text-red-500 font-bold">Booked</span>}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-6 text-center">
              All bookings require administrator approval. You will be notified of the status change.
            </p>
          </Card>
        </div>
        
      </div>
    </PageContainer>
  );
}
