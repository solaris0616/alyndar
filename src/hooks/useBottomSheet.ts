import { useEffect } from 'react';

let openSheetCount = 0;
let savedBodyOverflow = '';

export function useBottomSheet(isOpen: boolean, onClose: () => void) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    if (openSheetCount === 0) {
      savedBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      document.documentElement.dataset.sheetOpen = 'true';
    }
    openSheetCount += 1;

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      openSheetCount = Math.max(0, openSheetCount - 1);
      if (openSheetCount === 0) {
        document.body.style.overflow = savedBodyOverflow;
        delete document.documentElement.dataset.sheetOpen;
      }
    };
  }, [isOpen, onClose]);
}
