import type { ReactNode } from "react";
import { Dialog as BaseDialog } from "@base-ui/react/dialog";

export const Dialog = BaseDialog.Root;
export const DialogTrigger = BaseDialog.Trigger;
export const DialogClose = BaseDialog.Close;

/** A bottom sheet on phones and a centered dialog on wider screens. */
export function DialogContent({ children }: { children: ReactNode }) {
  return (
    <BaseDialog.Portal>
      <BaseDialog.Backdrop className="fixed inset-0 z-50 animate-fade bg-black/50" />
      {/* In Telegram the page can be taller than its visible part, which Telegram reports itself. */}
      <BaseDialog.Viewport className="fixed inset-x-0 top-0 z-50 grid h-[min(100dvh,var(--tg-viewport-height,100dvh))] items-end justify-items-center overflow-y-auto pt-[calc(0.75rem+var(--inset-top))] sm:items-center sm:px-6 sm:pb-6">
        <BaseDialog.Popup className="grid w-full max-w-md animate-sheet gap-4 glass [--glass-tint:rgb(30_13_20/80%)] rounded-t-3xl p-4 pb-[calc(1.75rem+var(--inset-bottom))] outline-none sm:rounded-3xl sm:p-5">
          {children}
        </BaseDialog.Popup>
      </BaseDialog.Viewport>
    </BaseDialog.Portal>
  );
}

export function DialogTitle({ children }: { children: ReactNode }) {
  return <BaseDialog.Title className="text-xl font-semibold">{children}</BaseDialog.Title>;
}
