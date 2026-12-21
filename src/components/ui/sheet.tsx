import type { ComponentProps, HTMLAttributes } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;

const sideStyles = {
  left: "inset-y-0 left-0 h-full w-80 max-w-[90vw] border-r",
  right: "inset-y-0 right-0 h-full w-[440px] max-w-[92vw] border-l",
} as const;

export const SheetContent = ({ side = "right", className, children, ...props }: ComponentProps<typeof DialogPrimitive.Content> & { side?: keyof typeof sideStyles }) => (
  <DialogPrimitive.Portal>
    <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs" />
    <DialogPrimitive.Content className={cn("fixed z-50 flex flex-col gap-4 border-border bg-card p-6 shadow-2xl overflow-y-auto", sideStyles[side], className)} {...props}>
      {children}
      <DialogPrimitive.Close className="absolute right-4 top-4 rounded-md p-1 opacity-70 hover:bg-accent hover:opacity-100 cursor-pointer">
        <X className="h-4 w-4" /><span className="sr-only">Close panel</span>
      </DialogPrimitive.Close>
    </DialogPrimitive.Content>
  </DialogPrimitive.Portal>
);

export const SheetHeader = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div className={cn("flex flex-col space-y-1.5 text-left pr-6", className)} {...props} />
);
export const SheetTitle = ({ className, ...props }: ComponentProps<typeof DialogPrimitive.Title>) => (
  <DialogPrimitive.Title className={cn("text-lg font-semibold", className)} {...props} />
);
export const SheetDescription = ({ className, ...props }: ComponentProps<typeof DialogPrimitive.Description>) => (
  <DialogPrimitive.Description className={cn("text-sm text-muted-foreground", className)} {...props} />
);
