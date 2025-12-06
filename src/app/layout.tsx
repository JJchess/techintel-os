import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import { dark } from "@clerk/themes";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "TechIntel OS",
  description: "Personal Technology Trend Radar",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider
      appearance={{
        baseTheme: dark,
        variables: { colorPrimary: "#06b6d4" },
      }}
    >
      <html lang="en">
        <body className={`${inter.className} antialiased overflow-hidden bg-[#050505]`}>
          {/* 
            Removed global Navbar and padding because the new HomeLayout 
            handles its own full-screen layout structure.
          */}
          {children}
        </body>
      </html>
    </ClerkProvider>
  );
}
