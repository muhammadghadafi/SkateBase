import { Link } from "react-router";
import { motion } from "motion/react";
import useAuth from "../stores/useAuth";
import useFavorites from "../stores/useFavorites";
import { formatSeconds } from "../helpers/helpers";
import { EASE, trackSpotlight } from "../helpers/motion";
import Icon from "./Icon";
import FavoriteButton from "./FavoriteButton";

/** YouTube tutorial card; opens the in-app player. */
export default function VideoCard({ video, index = 0 }) {
  const isAuthenticated = useAuth((state) => Boolean(state.token));
  const saved = useFavorites((state) => state.isVideoSaved(video.videoId));
  const pending = useFavorites((state) => Boolean(state.pending[`video:${video.videoId}`]));
  const toggleVideo = useFavorites((state) => state.toggleVideo);
  const duration = formatSeconds(video.durationSeconds);

  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-5% 0px" }}
      transition={{ duration: 0.7, ease: EASE, delay: (index % 3) * 0.1 }}
    >
      <Link to={`/tutorials/${video.videoId}`} className="group block">
        <div
          onMouseMove={trackSpotlight}
          className="spotlight relative aspect-video overflow-hidden rounded-2xl border border-line bg-panel-2 transition-[border-color,transform] duration-300 group-hover:-translate-y-1 group-hover:border-line-strong"
        >
          <img
            src={video.thumbnail || `https://i.ytimg.com/vi/${video.videoId}/hqdefault.jpg`}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={(e) => {
              e.currentTarget.src = `https://i.ytimg.com/vi/${video.videoId}/hqdefault.jpg`;
            }}
            className="h-full w-full object-cover transition-transform duration-[900ms] ease-out group-hover:scale-110"
          />
          <div className="absolute inset-0 flex items-center justify-center bg-ink/0 transition-colors duration-300 group-hover:bg-ink/40">
            <span className="relative flex size-16 scale-50 items-center justify-center rounded-full bg-accent text-ink opacity-0 transition-all duration-300 group-hover:scale-100 group-hover:opacity-100">
              <span className="absolute inset-0 animate-ping rounded-full bg-accent/40" />
              <Icon name="play" filled className="relative ml-0.5 size-6" />
            </span>
          </div>
          {duration && (
            <span className="absolute right-2.5 bottom-2.5 rounded-md bg-ink/85 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums">
              {duration}
            </span>
          )}
          {isAuthenticated && (
            <FavoriteButton
              saved={saved}
              pending={pending}
              onToggle={() => toggleVideo(video)}
              className="absolute top-2.5 right-2.5 z-10"
            />
          )}
        </div>
        <h3 className="mt-3 line-clamp-2 font-semibold leading-snug tracking-tight transition-colors group-hover:text-accent">
          {video.title}
        </h3>
        {video.channelName && <p className="mt-1 text-sm text-mute">{video.channelName}</p>}
      </Link>
    </motion.div>
  );
}
