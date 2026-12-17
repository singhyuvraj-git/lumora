"use client";

import { Toaster as SonnerToaster } from "sonner";

export function Toaster() {
  return (
    <SonnerToaster
      position="bottom-right"
      toastOptions={{
        style: {
          background: "#FFFFFF",
          color: "#1B1F3B",
          border: "1px solid #E7E2D9",
          borderRadius: "14px",
        },
      }}
    />
  );
}
