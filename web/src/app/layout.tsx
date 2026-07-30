import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import CometChatGate from "@/lib/cometchat/CometChatGate";

export const metadata: Metadata = {
  title: "Kindred — Dating",
  description:
    "Kindred dating app — discover, match, and connect. Phase A baseline (no chat yet).",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#f43f6b",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <CometChatGate>{children}</CometChatGate>
        </AuthProvider>
      </body>
    </html>
  );
}
