import type { Metadata, Viewport } from "next";
import { DM_Sans, Fraunces } from "next/font/google";
import { AppShell } from "@/components/AppShell";
import { AtmosphereBackdrop } from "@/components/AtmosphereBackdrop";
import { AtmosphereProvider } from "@/components/AtmosphereProvider";
import { DreamPsiProvider } from "@/components/DreamPsiProvider";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-display",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "DreamPsi — Ruang Refleksi Psikologi Harian",
  description:
    "AI Pendamping Refleksi Berbasis Ilmu Psikologi — Bukan Psikolog Klinis",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "DreamPsi",
  },
  icons: {
    icon: [
      { url: "/icons/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/icons/icon-192.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#111720",
  width: "device-width",
  initialScale: 1,
};

const ATMOSPHERE_INIT_SCRIPT = `
(function(){
  try {
    var m = localStorage.getItem("dreampsi-atmosphere-mode");
    var r = (m === "day" || m === "night") ? m : ((new Date().getHours() >= 6 && new Date().getHours() < 18) ? "day" : "night");
    document.documentElement.setAttribute("data-atmosphere", r);
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      data-atmosphere="night"
      suppressHydrationWarning
      className={`${fraunces.variable} ${dmSans.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: ATMOSPHERE_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full">
        <AtmosphereProvider>
          <AtmosphereBackdrop />
          <DreamPsiProvider>
            <AppShell>{children}</AppShell>
          </DreamPsiProvider>
        </AtmosphereProvider>
      </body>
    </html>
  );
}
