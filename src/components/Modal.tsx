import { useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';

interface ModalProps {
  label: string;
  onClose: () => void;
  initialFocus: RefObject<HTMLInputElement | null>;
  children: ReactNode;
  className: string;
}

export function Modal({ label, onClose, initialFocus, children, className }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    initialFocus.current?.focus();
    return () => dialog.close();
  }, [initialFocus]);

  return (
    <dialog ref={ref} aria-label={label} className={'site-dialog ' + className}
      onCancel={onClose} onClick={e => {
        if (e.target !== e.currentTarget) return;
        const { left, top, right, bottom } = e.currentTarget.getBoundingClientRect();
        if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) onClose();
      }}>
      {children}
    </dialog>
  );
}
