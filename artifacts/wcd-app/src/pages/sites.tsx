import { useGetWcdSites, useCheckWcdSiteNow } from "@workspace/api-client-react";
import { Link } from "wouter";
import { formatDistanceToNow } from "date-fns";
import { Plus, Search, Globe, Activity, AlertCircle, RefreshCw, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useState, useMemo } from "react";
import { useToast } from "@/hooks/use-toast";

export default function SitesList() {
  const { data: sites, isLoading } = useGetWcdSites();
  const [search, setSearch] = useState("");
  const { toast } = useToast();

  const checkSite = useCheckWcdSiteNow();

  const filteredSites = useMemo(() => {
    if (!sites) return [];
    return sites.filter(s => 
      s.name.toLowerCase().includes(search.toLowerCase()) || 
      s.url.toLowerCase().includes(search.toLowerCase())
    );
  }, [sites, search]);

  const handleManualCheck = (e: React.MouseEvent, id: number, name: string) => {
    e.preventDefault();
    e.stopPropagation();
    
    toast({
      title: "Scan Initiated",
      description: `Manually checking ${name} for changes...`,
    });
    
    checkSite.mutate({ id });
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Tracked Targets</h1>
          <p className="text-muted-foreground">Manage monitored websites and check frequencies.</p>
        </div>
        <Link href="/sites/new">
          <Button className="gap-2 shrink-0 group">
            <Plus className="w-4 h-4" />
            Add Target
            <div className="absolute inset-0 bg-white/20 group-hover:translate-x-full -translate-x-full transition-transform duration-700 skew-x-12"></div>
          </Button>
        </Link>
      </div>

      <div className="flex items-center gap-4 bg-card border border-border rounded-lg p-2 max-w-md shadow-sm focus-within:ring-1 focus-within:ring-primary focus-within:border-primary transition-all">
        <Search className="w-5 h-5 text-muted-foreground ml-2" />
        <Input 
          placeholder="Search by name or URL..." 
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 px-0"
        />
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className="h-24 w-full rounded-lg" />
          ))}
        </div>
      ) : filteredSites.length === 0 ? (
        <div className="border border-border border-dashed rounded-xl p-12 text-center bg-card/30 flex flex-col items-center">
          <Globe className="w-12 h-12 text-muted-foreground mb-4 opacity-50" />
          <h3 className="text-xl font-semibold mb-2">No targets found</h3>
          <p className="text-muted-foreground max-w-md mb-6">
            {search ? "No monitored sites match your search criteria." : "You haven't set up any monitoring targets yet."}
          </p>
          {!search && (
            <Link href="/sites/new">
              <Button variant="outline" className="gap-2">
                <Plus className="w-4 h-4" />
                Configure First Target
              </Button>
            </Link>
          )}
        </div>
      ) : (
        <div className="grid gap-4">
          {filteredSites.map(site => (
            <Link key={site.id} href={`/sites/${site.id}`}>
              <div className="group border border-border bg-card hover:border-primary/50 hover:bg-card/80 rounded-lg p-5 transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 overflow-hidden relative">
                
                {/* Status Indicator Bar */}
                <div className={`absolute left-0 top-0 bottom-0 w-1 ${
                  site.status === 'changed_major' ? 'bg-secondary' :
                  site.status === 'changed_minor' ? 'bg-primary' :
                  site.status === 'error' ? 'bg-destructive' :
                  site.isActive ? 'bg-muted' : 'bg-transparent'
                }`}></div>

                <div className="flex items-start sm:items-center gap-4 pl-2">
                  <div className={`p-3 rounded-md hidden sm:flex shrink-0 ${
                    site.status === 'error' ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary'
                  }`}>
                    {site.status === 'error' ? <AlertCircle className="w-5 h-5" /> : <Globe className="w-5 h-5" />}
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg flex items-center gap-2">
                      {site.name}
                      {!site.isActive && <Badge variant="outline" className="text-xs">Paused</Badge>}
                    </h3>
                    <p className="text-muted-foreground text-sm font-mono truncate max-w-xs md:max-w-md">
                      {site.url}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-6 text-sm sm:pl-2">
                  <div className="hidden md:block text-right">
                    <p className="text-muted-foreground text-xs uppercase tracking-wider mb-1">Status</p>
                    <SiteStatusBadge status={site.status} />
                  </div>

                  <div className="hidden lg:block text-right w-32">
                    <p className="text-muted-foreground text-xs uppercase tracking-wider mb-1">Last Check</p>
                    <p className="font-mono">
                      {site.lastCheckedAt ? formatDistanceToNow(new Date(site.lastCheckedAt), { addSuffix: true }) : 'Never'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button 
                      variant="ghost" 
                      size="icon"
                      className="h-9 w-9 text-muted-foreground hover:text-primary z-10"
                      onClick={(e) => handleManualCheck(e, site.id, site.name)}
                      title="Force Check Now"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </Button>
                    <div className="h-9 w-9 flex items-center justify-center text-muted-foreground group-hover:text-foreground transition-colors bg-muted/50 rounded-md">
                      <ChevronRight className="w-4 h-4" />
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function SiteStatusBadge({ status }: { status: string }) {
  switch (status) {
    case 'changed_major':
      return <Badge className="bg-secondary hover:bg-secondary/80">Major Change</Badge>;
    case 'changed_minor':
      return <Badge className="bg-primary text-primary-foreground hover:bg-primary/80">Minor Change</Badge>;
    case 'error':
      return <Badge variant="destructive">Error</Badge>;
    case 'pending':
      return <Badge variant="outline" className="border-primary/50 text-primary">Scanning...</Badge>;
    case 'unchanged':
    default:
      return <Badge variant="secondary" className="bg-muted text-muted-foreground">Unchanged</Badge>;
  }
}
