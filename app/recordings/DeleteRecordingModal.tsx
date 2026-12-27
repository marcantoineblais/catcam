"use client";

import { faTrashCan } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useCallback, useState } from "react";

import Modal from "@/components/modal/Modal";
import Button from "@/components/ui/Button";
import { getFormattedDate, getFormattedTime } from "@/libs/formatDate";
import { Video } from "@/models/video";

type Props = {
  video: Video | null;
  isOpen: boolean;
  onClose: () => void;
  /** Called once the recording was deleted on the server */
  onDeleted?: (video: Video) => void;
};

export default function DeleteRecordingModal({
  video,
  isOpen,
  onClose,
  onDeleted,
}: Props) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Must stay stable: Modal replays its closing step when onUnmount changes,
  // and the list re-renders several times a second while a video plays
  const clearError = useCallback(() => setError(null), []);

  function close() {
    if (!isDeleting) onClose();
  }

  async function confirmDelete() {
    if (!video) return;

    setIsDeleting(true);
    setError(null);
    try {
      const response = await fetch("/api/videos/delete", {
        method: "POST",
        body: JSON.stringify({ src: video.src }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.ok) {
        throw new Error(data?.message ?? response.statusText);
      }

      onDeleted?.(video);
      onClose();
    } catch (error) {
      console.error("[Recordings] Failed to delete video:", error);
      setError("Could not delete this recording. Please try again later.");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <Modal
      header="Delete recording?"
      isOpen={isOpen}
      onClose={close}
      onUnmount={clearError}
      closeOnOutsideClick
      footer={
        <>
          <Button onClick={close} disabled={isDeleting}>
            Cancel
          </Button>
          <Button color="danger" onClick={confirmDelete} disabled={isDeleting}>
            <FontAwesomeIcon icon={faTrashCan} />
            {isDeleting ? "Deleting…" : "Delete"}
          </Button>
        </>
      }
    >
      <p>
        The recording from{" "}
        <span className="font-semibold text-text">
          {video?.timestamp &&
            `${getFormattedDate(video.timestamp)} at ${getFormattedTime(video.timestamp)}`}
        </span>{" "}
        will be permanently deleted from the server. This cannot be undone.
      </p>
      {error && <p className="mt-2 text-danger">{error}</p>}
    </Modal>
  );
}
