'use client';

import { createContext, useCallback, useContext, useState } from 'react';

type PortalProfileModalContextValue = {
  open: boolean;
  openProfileModal: () => void;
  closeProfileModal: () => void;
};

const PortalProfileModalContext = createContext<PortalProfileModalContextValue | null>(null);

/**
 * Coordinates opening/closing an in-shell profile modal (used for Member Profile)
 * from both the bottom sidebar profile control and the top header profile control.
 */
export function PortalProfileModalProvider({
  onBeforeOpen,
  children,
}: {
  onBeforeOpen?: () => void;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  const openProfileModal = useCallback(() => {
    onBeforeOpen?.();
    setOpen(true);
  }, [onBeforeOpen]);

  const closeProfileModal = useCallback(() => {
    setOpen(false);
  }, []);

  return (
    <PortalProfileModalContext.Provider
      value={{ open, openProfileModal, closeProfileModal }}
    >
      {children}
    </PortalProfileModalContext.Provider>
  );
}

export function usePortalProfileModal(): PortalProfileModalContextValue {
  const ctx = useContext(PortalProfileModalContext);
  if (!ctx) {
    return {
      open: false,
      openProfileModal: () => {},
      closeProfileModal: () => {},
    };
  }
  return ctx;
}
