"use client";

import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export function WorkspaceButton({ className, ...props }: ComponentProps<"button">) {
  const variant = className?.includes("tw-danger") ? "outline" : className?.includes("tw-link") ? "link" :
    className?.includes("tw-secondary") ? "outline" : "default";
  return <Button variant={variant} className={cn("workspace-button", className)} {...props} />;
}

export function WorkspaceConfirmDialog({ open, onOpenChange, title, description, confirmLabel, onConfirm }: {
  open: boolean; onOpenChange: (open: boolean) => void; title: string; description: string; confirmLabel: string; onConfirm: () => void;
}) {
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="workspace-theme ws-dialog">
    <DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription>{description}</DialogDescription></DialogHeader>
    <DialogFooter><Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
      <Button variant="destructive" onClick={() => { onOpenChange(false); onConfirm(); }}>{confirmLabel}</Button></DialogFooter>
  </DialogContent></Dialog>;
}

export function WorkspaceInput(props: ComponentProps<"input">) {
  return props.type === "checkbox" ? <input {...props} /> : <Input {...props} />;
}

export function WorkspaceTextarea(props: ComponentProps<"textarea">) {
  return <Textarea {...props} />;
}

export function WorkspaceLabel({ className, ...props }: ComponentProps<"label">) {
  return <Label className={cn("workspace-label", className)} {...props} />;
}

export function WorkspaceSelect({ value, onChange, options, label }: {
  value: string; onChange: (value: string) => void; options: { value: string; label: string }[]; label: string;
}) {
  return <Select value={value} onValueChange={onChange}><SelectTrigger aria-label={label}><SelectValue placeholder="Select a role" /></SelectTrigger>
    <SelectContent className="workspace-theme">{options.map(option => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectContent>
  </Select>;
}
