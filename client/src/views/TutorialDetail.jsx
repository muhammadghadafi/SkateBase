import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import api from "@/lib/api";
import Button from "@/components/Button";

export default function TutorialDetail() {
  const [video, setVideo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { videoId } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const { data } = await api.get(`/tutorials/${videoId}`);
        setVideo(data.video || null);
      } catch (err) {
        setError(err.response?.data?.message || "Video not found.");
      } finally {
        setLoading(false);
      }
    })();
  }, [videoId]);

  if (loading) return (
    <div className="min-h-screen bg-skate-bg flex items-center justify-center"><div className="h-40 w-40 rounded-2xl border border-skate-border bg-skate-surface-2 animate-pulse" /></div>
  );
  if (error) return (
    <div className="min-h-screen bg-skate-bg flex items-center justify-center p-6">
      <div className="text-center rounded-xl border border-skate-border bg-skate-surface p-8">
        <p className="text-text-secondary mb-4">{error}</p>
        <Button onClick={() => navigate("/tutorials")}>Back to tutorials</Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-skate-bg px-6 py-8">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex items-center gap-2">
          <a href="/tutorials" className="text-sm font-medium text-slate-300 hover:text-white">
            ← Back to tutorials
          </a>
        </div>
        <div className="rounded-2xl border border-skate-border bg-skate-surface overflow-hidden shadow-lg mb-6">
          <div className="relative h-[640px] w-full overflow-hidden">
            <iframe
              title={video.title}
              src={`https://www.youtube.com/embed/${video.videoId}`}
              className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              loading="lazy"
            />
          </div>
        </div>
        <h1 className="font-display text-2xl font-bold text-text mb-2">{video.title}</h1>
        <p className="text-text-secondary text-sm mb-6">{video.channelName}</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-text-secondary border-t border-skate-border/50 pt-5">
          <p className="flex items-center gap-2">Published {new Date(video.publishedAt).toLocaleDateString()}</p>
          {video.viewCount && <p className="flex items-center gap-2 text-right">{Number(video.viewCount).toLocaleString()} views</p>}
        </div>
        <div className="mt-6">
          <a href={video.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-lg bg-slate-200 px-5 py-2.5 text-sm font-bold text-[#17232e] hover:bg-white transition-colors">
            Open on YouTube
          </a>
        </div>
      </div>
    </div>
  );
}