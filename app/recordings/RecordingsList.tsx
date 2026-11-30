"use client";

import {
  faCircleCheck,
  faDownload,
  faTrashCan,
  faVideoSlash,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useState } from "react";
import { twMerge } from "tailwind-merge";

import Loading from "@/components/Loader";
import { useModal } from "@/components/modal/useModal";
import { ContextMenuItem } from "@/components/ui/ContextMenu";
import { useVideoPlayer } from "@/components/video/provider/VideoPlayerProvider";
import IntersectionObserverProvider from "@/hooks/useIntersectionObserver";
import { useSession } from "@/hooks/useSession";
import { Video } from "@/models/video";

import VideoCard from "../../components/VideoCard";
import DeleteRecordingModal from "./DeleteRecordingModal";

type RecordingsListProps = {
  isLoading?: boolean;
  nothingToLoad?: boolean;
  emptyMessage?: string;
  onVideoDeleted?: (video: Video) => void;
} & React.ComponentProps<"div">;
export default function RecordingsList({
  isLoading = false,
  nothingToLoad = false,
  emptyMessage = "No videos available",
  onVideoDeleted,
  className,
  onScroll,
  onScrollEnd,
  ...props
}: RecordingsListProps) {
  const { currentVideo, queue: videos, selectVideo } = useVideoPlayer();
  const {
    session: { permissions },
  } = useSession();
  const deleteModal = useModal();
  const [container, setContainer] = useState<Element | null>(null);
  const [videoToDelete, setVideoToDelete] = useState<Video | null>(null);
  const isAdmin = permissions === "all";

  function getMenuItems(video: Video): ContextMenuItem[] {
    const items: ContextMenuItem[] = [
      {
        label: "Download",
        icon: faDownload,
        href: `/api/video?path=${encodeURIComponent(video.src)}&download=1`,
        download: true,
      },
    ];

    if (isAdmin) {
      items.push({
        label: "Delete",
        icon: faTrashCan,
        color: "danger",
        onSelect: () => {
          setVideoToDelete(video);
          deleteModal.onOpen();
        },
      });
    }

    return items;
  }

  const deleteRecordingModal = (
    <DeleteRecordingModal
      video={videoToDelete}
      isOpen={deleteModal.isOpen}
      onClose={deleteModal.onClose}
      onUnmount={() => setVideoToDelete(null)}
      onDeleted={(video) => onVideoDeleted?.(video)}
    />
  );

  if (videos.length === 0 && !isLoading) {
    return (
      <div className="w-full py-12 flex flex-col justify-center items-center gap-3 text-center">
        <span className="grid size-12 place-items-center rounded-2xl bg-text/5 text-muted">
          <FontAwesomeIcon icon={faVideoSlash} size="lg" />
        </span>
        <p className="text-sm text-muted">{emptyMessage}</p>
        {deleteRecordingModal}
      </div>
    );
  }

  return (
    <IntersectionObserverProvider root={container}>
      <div
        className={twMerge(
          "w-full h-full flex flex-col items-center overflow-hidden",
          className,
        )}
        {...props}
      >
        <div
          className="relative w-full h-full px-2.5 md:px-3.5 pb-3 flex justify-start content-start flex-wrap overflow-y-auto"
          onScroll={onScroll}
          onScrollEnd={onScrollEnd}
          ref={setContainer}
        >
          {videos.map((video) => {
            const isSelected = video.src === currentVideo?.src;

            return (
              <VideoCard
                key={video.src}
                thumbnail={video.thumbnail}
                timestamp={video.timestamp}
                isSelected={isSelected}
                menuItems={getMenuItems(video)}
                onClick={() => selectVideo(video)}
              />
            );
          })}

          {nothingToLoad && (
            <div className="w-full py-6 flex justify-center items-center gap-2 text-sm text-muted">
              <FontAwesomeIcon icon={faCircleCheck} />
              <span>You&apos;re all caught up</span>
            </div>
          )}

          {isLoading && (
            <Loading
              className="w-full py-4 flex justify-center items-center"
              size={"md"}
            />
          )}
        </div>
      </div>

      {deleteRecordingModal}
    </IntersectionObserverProvider>
  );
}
