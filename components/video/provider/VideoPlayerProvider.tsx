"use client";

import {
  createContext,
  Dispatch,
  ReactNode,
  RefObject,
  SetStateAction,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

import { Video } from "@/models/video";

import useVideoFullscreen from "../hooks/useVideoFullscreen";
import useVideoPlayback from "../hooks/useVideoPlayback";

type VideoPlayerContextValue = {
  queue: Video[];
  setQueue: Dispatch<SetStateAction<Video[]>>;

  currentVideo: Video | null;
  selectVideo: (video: Video | null) => void;
  next: () => void;
  previous: () => void;

  videoRef: RefObject<HTMLVideoElement | null>;

  isPlaying: boolean;
  isLoaded: boolean;
  isBuffering: boolean;

  play: () => Promise<void>;
  pause: () => void;
  seek: (time: number) => void;

  videoEvents: {
    onCanPlay: () => void;
    onTimeUpdate: () => void;
    onDurationChange: () => void;
    onProgress: () => void;
    onPlay: () => void;
    onPause: () => void;
    onEnded: () => void;
    onWaiting: () => void;
  };

  isFullscreen: boolean;
  toggleFullscreen: () => void;
};

type VideoProgressContextValue = {
  currentTime: number;
  buffer: number;
  duration: number;
};

const VideoPlayerContext = createContext<VideoPlayerContextValue | null>(null);
const VideoProgressContext = createContext<VideoProgressContextValue | null>(
  null,
);

type Props = {
  initialQueue?: Video[];
  children: ReactNode;
};

export function VideoPlayerProvider({ initialQueue = [], children }: Props) {
  const [queue, setQueue] = useState(initialQueue);
  const [currentVideo, setCurrentVideo] = useState<Video | null>(null);

  const { playback, progress } = useVideoPlayback({
    src: currentVideo?.src ?? "",
    isLiveStream: currentVideo?.isLiveStream ?? false,
  });

  const { isFullscreen, toggleFullscreen } = useVideoFullscreen({
    isReady: currentVideo !== null,
  });

  const selectVideo = useCallback(
    (video: Video | null) => setCurrentVideo(video),
    [],
  );

  const next = useCallback(() => {
    const currentIndex = queue.findIndex(
      (video) => video.src === currentVideo?.src,
    );
    const nextIndex = currentIndex + 1;
    if (nextIndex < queue.length) {
      setCurrentVideo(queue[nextIndex]);
    }
  }, [currentVideo, queue]);

  const previous = useCallback(() => {
    const currentIndex = queue.findIndex(
      (video) => video.src === currentVideo?.src,
    );
    const previousIndex = currentIndex - 1;
    if (previousIndex >= 0) {
      setCurrentVideo(queue[previousIndex]);
    }
  }, [currentVideo, queue]);

  // Must stay memoized: the provider re-renders on every playback tick, and a
  // new value here would re-render the whole page along with it
  const player = useMemo(
    () => ({
      ...playback,
      isFullscreen,
      toggleFullscreen,
      queue,
      setQueue,
      currentVideo,
      selectVideo,
      next,
      previous,
    }),
    [
      playback,
      isFullscreen,
      toggleFullscreen,
      queue,
      currentVideo,
      selectVideo,
      next,
      previous,
    ],
  );

  return (
    <VideoPlayerContext.Provider value={player}>
      <VideoProgressContext.Provider value={progress}>
        {children}
      </VideoProgressContext.Provider>
    </VideoPlayerContext.Provider>
  );
}

export function useVideoPlayer() {
  const context = useContext(VideoPlayerContext);

  if (!context) {
    throw new Error("useVideoPlayer must be used inside VideoPlayerProvider");
  }

  return context;
}

/**
 * Playback position. Re-renders the caller several times a second while a
 * video plays, so only use it in small components that display it. To read the
 * time once (e.g. in a click handler), use `videoRef` instead.
 */
export function useVideoProgress() {
  const context = useContext(VideoProgressContext);

  if (!context) {
    throw new Error("useVideoProgress must be used inside VideoPlayerProvider");
  }

  return context;
}
