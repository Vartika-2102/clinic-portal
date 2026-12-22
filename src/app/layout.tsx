
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://clinicportal.com"),

  title: {
    default: "ClinicPortal | Care Made Simpler",
    template: "%s | ClinicPortal",
  },

  description:
    "ClinicPortal makes healthcare management simpler. Manage appointments, connect with clinic teams and access patient records through one convenient platform.",

  applicationName: "ClinicPortal",

  keywords: [
    "ClinicPortal",
    "Healthcare Management",
    "Online Appointment Booking",
    "Patient Portal",
    "Clinic Management",
    "Medical Records",
  ],

  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body
        className="min-h-full flex flex-col"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
