"use client";

import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useEffect, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { twJoin } from "tailwind-merge";

export type ContextMenuItem = {
  label: string;
  icon: IconDefinition;
  color?: "default" | "danger";
  /** Renders the item as a link (e.g. a download) */
  href?: string;
  download?: boolean;
  onSelect?: () => void;
};

export type ContextMenuPosition = {
  x: number;
  y: number;
  /** "end" lines the menu's right edge up with x (for a menu button) */
  align?: "start" | "end";
};

type Props = {
  position: ContextMenuPosition | null;
  items: ContextMenuItem[];
  /** Element that opened the menu: pressing it again is left to its own handler */
  anchor?: HTMLElement | null;
  onClose: () => void;
};

const VIEWPORT_MARGIN = 8;

export default function ContextMenu({
  position,
  items,
  anchor,
  onClose,
}: Props) {
  const menuRef = useRef<HTMLDivElement>(null);

  // Place the menu, keeping it inside the viewport
  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (!menu || !position) return;

    const { width, height } = menu.getBoundingClientRect();
    let left = position.align === "end" ? position.x - width : position.x;
    let top = position.y;

    if (top + height > window.innerHeight - VIEWPORT_MARGIN) {
      top = Math.max(VIEWPORT_MARGIN, top - height);
    }
    left = Math.min(
      Math.max(VIEWPORT_MARGIN, left),
      window.innerWidth - width - VIEWPORT_MARGIN,
    );

    menu.style.left = `${left}px`;
    menu.style.top = `${top}px`;
    menu.querySelector<HTMLElement>("[role=menuitem]")?.focus();
  }, [position]);

  useEffect(() => {
    if (!position) return;

    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (menuRef.current?.contains(target) || anchor?.contains(target)) {
        return;
      }
      onClose();
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    // Any scroll would leave the menu floating away from its card
    window.addEventListener("scroll", onClose, true);
    window.addEventListener("resize", onClose);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", onClose, true);
      window.removeEventListener("resize", onClose);
    };
  }, [position, anchor, onClose]);

  if (!position || items.length === 0) return null;

  const itemClasses = twJoin(
    "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-left",
    "cursor-pointer transition-colors duration-150 outline-none",
    "hover:bg-text/6 focus-visible:bg-text/6",
    "data-danger:text-danger data-danger:hover:bg-danger/10 data-danger:focus-visible:bg-danger/10",
  );

  return createPortal(
    <div
      ref={menuRef}
      role="menu"
      className="card fixed z-50 min-w-44 p-1.5 shadow-elevated animate-pop"
      style={{ left: position.x, top: position.y }}
      // Portals still bubble React events to the card underneath
      onClick={(event) => event.stopPropagation()}
      onContextMenu={(event) => event.preventDefault()}
    >
      {items.map((item) => {
        const content = (
          <>
            <FontAwesomeIcon icon={item.icon} className="w-4 opacity-80" />
            <span>{item.label}</span>
          </>
        );
        const isDanger = item.color === "danger" || undefined;

        function handleSelect() {
          item.onSelect?.();
          onClose();
        }

        return item.href ? (
          <a
            key={item.label}
            role="menuitem"
            href={item.href}
            download={item.download}
            data-danger={isDanger}
            className={itemClasses}
            onClick={handleSelect}
          >
            {content}
          </a>
        ) : (
          <button
            key={item.label}
            type="button"
            role="menuitem"
            data-danger={isDanger}
            className={itemClasses}
            onClick={handleSelect}
          >
            {content}
          </button>
        );
      })}
    </div>,
    document.body,
  );
}
