import { useState } from "react";
import { useNavigate } from "react-router";
import SpotForm from "@/components/SpotForm";
import Button from "@/components/Button";

export default function SpotCreate() {
  const navigate = useNavigate();
  const [saved, setSaved] = useState(false);

  return (
    <div className="min-h-screen bg-skate-bg px-6 py-8">
      <div className="mx-auto max-w-2xl">
        <div className="mb-8 flex items-center gap-2">
          <Button variant="outline" onClick={() => navigate("/spots")}>
            ← Back to spots
          </Button>
        </div>
        <h1 className="font-display text-3xl font-bold text-text mb-2">Add a Skate Spot</h1>
        <p className="text-text-muted text-sm mb-10">Share a new spot with the community.</p>
        <div className="rounded-2xl border border-skate-border bg-skate-surface p-6 sm:p-8 shadow-sm">
          <SpotForm onSave={() => setSaved(true)} onCancel={() => navigate("/spots")} />
        </div>
        {saved && (
          <div className="mt-6 rounded-lg border border-slate-400/50 bg-slate-400/10 p-4 text-sm text-slate-300">
            Spot created! <Button variant="ghost" onClick={() => navigate("/spots")} className="ml-3 text-xs">View all spots</Button>
          </div>
        )}
      </div>
    </div>
  );
}