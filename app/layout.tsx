import type { Metadata } from "next";
import { Newsreader, Plus_Jakarta_Sans, Poppins } from "next/font/google";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500"],
  style: ["italic"],
  variable: "--font-serif-italic",
  display: "swap",
});

export const metadata: Metadata = {
  title: "remove.bg Studio — Remove Image Background 100% Automatically and Free",
  description:
    "Remove image backgrounds automatically in seconds with open-source BiRefNet AI. Download transparent cutouts in Low, Medium, 1920px HD, or Original size.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${poppins.variable} ${jakarta.variable} ${newsreader.variable}`}
    >
      <body className="min-h-screen bg-white text-[#454545] antialiased selection:bg-[#05F283]/25 selection:text-[#141618]">
        {children}
      </body>
    </html>
  );
}
