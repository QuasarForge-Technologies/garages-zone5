"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { motion } from "framer-motion";

export function Dialog({ title, description, onClose, children }: { title: string; description: string; onClose: () => void; children: ReactNode }) {
  return <DialogPrimitive.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay asChild>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-[2px]" />
      </DialogPrimitive.Overlay>
      <DialogPrimitive.Content asChild>
        <motion.section initial={{ opacity: 0, x: "-50%", y: "-47%", scale: .98 }} animate={{ opacity: 1, x: "-50%", y: "-50%", scale: 1 }} className="fixed left-1/2 top-1/2 z-50 max-h-[92vh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-3xl bg-white p-5 shadow-float focus:outline-none sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div><DialogPrimitive.Title className="text-lg font-semibold">{title}</DialogPrimitive.Title><DialogPrimitive.Description className="mt-1 text-sm text-slate-500">{description}</DialogPrimitive.Description></div>
            <DialogPrimitive.Close aria-label="Close dialog" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={18} /></DialogPrimitive.Close>
          </div>
          {children}
        </motion.section>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  </DialogPrimitive.Root>;
}
