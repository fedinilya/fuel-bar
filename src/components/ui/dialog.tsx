import type { ComponentProps } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { cn } from "@/lib/utils";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

/** A bottom sheet on phones and a centered dialog on wider screens. */
export function DialogContent({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.Content>) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 grid animate-fade items-end justify-items-center overflow-y-auto bg-black/50 pt-6 sm:items-center sm:p-6">
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className={cn(
            "grid w-full max-w-md animate-sheet gap-4 glass [--glass-tint:rgb(30_13_20/80%)] rounded-t-3xl p-4 pb-[max(1rem,env(safe-area-inset-bottom))] outline-none sm:rounded-3xl sm:p-5",
            className,
          )}
          {...props}
        />
      </DialogPrimitive.Overlay>
    </DialogPrimitive.Portal>
  );
}

export function DialogTitle({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.Title>) {
  return <DialogPrimitive.Title className={cn("text-xl font-semibold", className)} {...props} />;
}
