import { useEffect, useRef } from 'react';

interface VideoLightboxProps {
  open: boolean;
  videoId: string;
  title: string;
  onClose: () => void;
}

/** Video resmi YouTube di dialog modal; iframe baru dipasang saat dibuka. */
export function VideoLightbox({ open, videoId, title, onClose }: VideoLightboxProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="lightbox"
      aria-label={`Video: ${title}`}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="lightbox__top">
        <p className="eyebrow">Sedang diputar · {title}</p>
        <button type="button" className="btn btn--compact" onClick={onClose}>
          Tutup <span aria-hidden="true">✕</span>
        </button>
      </div>
      <div className="lightbox__frame">
        {open && (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&modestbranding=1`}
            title={title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          />
        )}
      </div>
      <p className="lightbox__note">
        Video resmi dari YouTube.{' '}
        <a href={`https://www.youtube.com/watch?v=${videoId}`} target="_blank" rel="noreferrer">
          Buka di YouTube ↗
        </a>
      </p>
    </dialog>
  );
}
