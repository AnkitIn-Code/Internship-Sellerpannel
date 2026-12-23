import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';

function computeMenuPosition(triggerEl) {
  const rect = triggerEl?.getBoundingClientRect();
  if (!rect) {
    return null;
  }
  const workspace = triggerEl.closest('main')?.getBoundingClientRect();
  const spaceBelow = window.innerHeight - rect.bottom;
  const openUpward = spaceBelow < 140;
  return {
    top: openUpward ? rect.top - 118 : rect.bottom + 4,
    right: Math.max(8, window.innerWidth - rect.right),
    offscreen: rect.bottom < (workspace?.top ?? 0) || rect.top > (workspace?.bottom ?? window.innerHeight),
  };
}

export function ProductRowActions({ product, onRequestDelete }) {
  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState({ top: 0, right: 0 });
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  const toggleMenu = () => {
    if (open) {
      setOpen(false);
      return;
    }

    const pos = computeMenuPosition(triggerRef.current);
    if (pos) {
      setMenuPos({ top: pos.top, right: pos.right });
    }
    setOpen(true);
  };

  useEffect(() => {
    if (!open) {
      return;
    }

    const handlePointerDown = (event) => {
      if (
        !triggerRef.current?.contains(event.target) &&
        !menuRef.current?.contains(event.target)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handleViewportChange = (event) => {
      if (event.type === 'resize') {
        setOpen(false);
        return;
      }
      if (
        event.target === document ||
        event.target === window ||
        (event.target instanceof Node &&
          event.target.contains(triggerRef.current))
      ) {
        const pos = computeMenuPosition(triggerRef.current);
        if (!pos || pos.offscreen) {
          setOpen(false);
        } else {
          setMenuPos({ top: pos.top, right: pos.right });
        }
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleViewportChange, true);
    window.addEventListener('resize', handleViewportChange);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleViewportChange, true);
      window.removeEventListener('resize', handleViewportChange);
    };
  }, [open]);

  return (
    <div className="flex justify-end">
      <button
        ref={triggerRef}
        type="button"
        onClick={toggleMenu}
        aria-label={`Actions for ${product.name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        className="inline-flex h-8 w-8 items-center justify-center rounded-[7px] text-[var(--sp-text-secondary)] hover:bg-[var(--sp-bg-hover)] hover:text-[var(--sp-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sp-accent)]"
      >
        <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
      </button>

      {open ? (
        <div
          ref={menuRef}
          role="menu"
          aria-label={`Row actions for ${product.name}`}
          style={{ top: `${menuPos.top}px`, right: `${menuPos.right}px` }}
          className="fixed z-50 w-40 rounded-[9px] border border-[var(--sp-border)] bg-white p-1 shadow-lg"
        >
          <Link
            to={`/products/${product.id}`}
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex w-full items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-[13px] font-medium text-[var(--sp-text-primary)] hover:bg-[var(--sp-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sp-accent)]"
          >
            <Eye
              className="h-3.5 w-3.5 text-[var(--sp-text-secondary)]"
              aria-hidden="true"
            />
            <span>View product</span>
          </Link>
          <Link
            to={`/products/${product.id}/edit`}
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex w-full items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-[13px] font-medium text-[var(--sp-text-primary)] hover:bg-[var(--sp-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sp-accent)]"
          >
            <Pencil
              className="h-3.5 w-3.5 text-[var(--sp-text-secondary)]"
              aria-hidden="true"
            />
            <span>Edit product</span>
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onRequestDelete(product);
            }}
            className="flex w-full items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-left text-[13px] font-medium text-[#B91C1C] hover:bg-[#FEE2E2]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Delete product</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
