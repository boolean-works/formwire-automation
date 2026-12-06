import type { Metadata, Viewport } from "next"
import { Inter_Tight, JetBrains_Mono } from "next/font/google"
import { product, siteUrl } from "@/lib/site"
import { Toasts } from "@/components/ui/toasts"
import "./globals.css"

const inter = Inter_Tight({ variable: "--font-inter-tight", subsets: ["latin"], display: "swap" })
const mono = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], display: "swap" })

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: `${product.name}: enquiry-to-CRM automation`, template: `%s · ${product.name}` },
  description: product.description,
  applicationName: product.name,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: product.name,
    title: `${product.name}: enquiry-to-CRM automation`,
    description: product.description,
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Formwire flow builder" }],
  },
  icons: { icon: "/icon.svg" },
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8fafc" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1222" },
  ],
}

/** Applies the saved or system theme before first paint, so there's no flash. */
const themeScript = `try{var t=localStorage.getItem("fw-theme");var d=t?t==="dark":matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d)}catch(e){}`

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${mono.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh bg-bg text-fg">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[80] focus:rounded-md focus:bg-violet-strong focus:px-4 focus:py-2 focus:text-white">Skip to content</a>
        {children}
        <Toasts />
      </body>
    </html>
  )
}
