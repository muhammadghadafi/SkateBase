import { useNavigate } from "react-router";
import ActivityForm from "@/components/ActivityForm";
import Button from "@/components/Button";
import Icon from "@/components/Icon";

export default function ActivityCreate() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-skate-bg px-6 py-8">
      <div className="mx-auto max-w-2xl">
        <div className="mb-8 flex items-center gap-2">
          <Button variant="outline" onClick={() => navigate("/activities")}>
            <Icon name="chevronLeft" className="w-4 h-4 mr-1.5" /> Back to activities
          </Button>
        </div>
        <h1 className="font-display text-3xl font-bold text-text mb-2">Log Activity</h1>
        <p className="text-text-muted text-sm mb-10">Record a skateboarding session.</p>
        <div className="rounded-2xl border border-skate-border bg-skate-surface p-6 sm:p-8 shadow-sm">
          <ActivityForm onSave={() => navigate("/activities")} onCancel={() => navigate("/activities")} />
        </div>
      </div>
    </div>
  );
}