"use client";

import { useFormStatus } from "react-dom";
import { Loader2, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";

interface LogoutButtonProps {
  variant?: "outline" | "ghost";
  hideLabelOnMobile?: boolean;
}

export function LogoutButton({
  variant = "outline",
  hideLabelOnMobile = false,
}: LogoutButtonProps) {
  const { pending } = useFormStatus();

  return (
    <Button
      type="submit"
      variant={variant}
      size="sm"
      disabled={pending}
      className="h-9"
    >
      {pending ? (
        <Loader2 className="size-4 animate-spin" />
      ) : (
        <LogOut className="size-4" />
      )}
      <span className={hideLabelOnMobile ? "hidden sm:inline" : undefined}>
        {pending ? "Keluar..." : "Keluar"}
      </span>
    </Button>
  );
}