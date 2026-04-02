import { useCreateWcdSite, getGetWcdSitesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { useState } from "react";
import { ArrowLeft, Globe, Mail, Clock, Plus } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

export default function SiteForm() {
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [form, setForm] = useState({
    url: "",
    name: "",
    checkIntervalMinutes: 5,
    alertEmail: "",
  });

  const createSite = useCreateWcdSite({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetWcdSitesQueryKey() });
        toast({ title: "Target added", description: `Now monitoring ${form.name}` });
        navigate("/sites");
      },
      onError: (err: unknown) => {
        const msg = err instanceof Error ? err.message : "Failed to add site";
        toast({ title: "Error", description: msg, variant: "destructive" });
      },
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createSite.mutate({
      data: {
        url: form.url,
        name: form.name,
        checkIntervalMinutes: form.checkIntervalMinutes,
        alertEmail: form.alertEmail || null,
      },
    });
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center gap-4">
        <Link href="/sites">
          <Button variant="ghost" size="icon" className="rounded-full">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Add Monitoring Target</h1>
          <p className="text-muted-foreground mt-1">Track a website for changes</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-card border border-border rounded-xl p-8 space-y-6 shadow-lg">
        <div className="space-y-2">
          <Label htmlFor="url" className="flex items-center gap-2 text-sm font-medium">
            <Globe className="w-4 h-4 text-primary" />
            Website URL
          </Label>
          <Input
            id="url"
            type="url"
            placeholder="https://example.com"
            value={form.url}
            onChange={(e) => setForm({ ...form, url: e.target.value })}
            required
            className="font-mono"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="name" className="text-sm font-medium">Display Name</Label>
          <Input
            id="name"
            placeholder="My Company Blog"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="interval" className="flex items-center gap-2 text-sm font-medium">
            <Clock className="w-4 h-4 text-primary" />
            Check Interval (minutes)
          </Label>
          <Input
            id="interval"
            type="number"
            min={1}
            max={1440}
            value={form.checkIntervalMinutes}
            onChange={(e) => setForm({ ...form, checkIntervalMinutes: Number(e.target.value) })}
          />
          <p className="text-xs text-muted-foreground">How often to automatically check for changes</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="email" className="flex items-center gap-2 text-sm font-medium">
            <Mail className="w-4 h-4 text-primary" />
            Alert Email <span className="text-muted-foreground font-normal">(optional)</span>
          </Label>
          <Input
            id="email"
            type="email"
            placeholder="alerts@yourteam.com"
            value={form.alertEmail}
            onChange={(e) => setForm({ ...form, alertEmail: e.target.value })}
          />
          <p className="text-xs text-muted-foreground">Receive email alerts when major changes are detected</p>
        </div>

        <div className="flex gap-3 pt-2">
          <Button type="submit" className="gap-2" disabled={createSite.isPending}>
            <Plus className="w-4 h-4" />
            {createSite.isPending ? "Adding..." : "Add Target"}
          </Button>
          <Link href="/sites">
            <Button type="button" variant="outline">Cancel</Button>
          </Link>
        </div>
      </form>
    </div>
  );
}
