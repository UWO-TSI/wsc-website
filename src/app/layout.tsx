import type { Metadata } from "next";
import { Archivo, Instrument_Sans } from "next/font/google";
import ClientLayout from "@/components/layout/client-layout";
import { SHARED_OPEN_GRAPH } from "@/lib/page-metadata";
import { getSiteContent, getSiteImages } from "@/lib/content/server";
import "./globals.css";

/* Three families, each with one job. Mixing the jobs is how this stops
   looking like WSC Floor and starts looking like every other site. */

const archivo = Archivo({
  subsets: ["latin"],
  variable: "--font-archivo",
  display: "swap",
});

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-instrument",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://westernsalesclub.ca"),
  title: {
    default: "Western Sales Club",
    template: "%s | Western Sales Club",
  },
  /*
    The description, canonical and og:url here are the home page's: the home
    page sets no metadata of its own, so it takes the root's. Every other
    route sets its own through pageMetadata or UNLISTED_METADATA
    (src/lib/page-metadata.ts).

    The share image is src/app/opengraph-image.png, a Next file convention:
    Next serves it at /opengraph-image.png. SHARED_OPEN_GRAPH names that
    route explicitly, because a route that sets its own openGraph replaces
    this one whole and would otherwise drop the image.
  */
  description:
    "Western University's student-run sales organization. Workshops, competitions and industry mentorship for students who want to sell.",
  alternates: { canonical: "/" },
  openGraph: { ...SHARED_OPEN_GRAPH, url: "/" },
  twitter: {
    card: "summary_large_image",
  },
  robots: {
    index: true,
    follow: true,
  },
};

/* The day this render was made, in the club's time zone, as YYYY-MM-DD.
   Hydration uses it for anything date-dependent (useToday), because the
   HTML may be served from the cache on a later day. */
function renderedOn(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto" }).format(new Date());
}

/*
  Every public page's editable copy and photos are read here, on the server,
  so the HTML already holds what the admin published
  (src/lib/content/server.ts). A failed read throws: Vercel then keeps the
  last good render rather than serving anything else.
*/
export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [content, images] = await Promise.all([getSiteContent(), getSiteImages()]);

  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${archivo.variable} ${instrumentSans.variable}`}
    >
      <body>
        <ClientLayout content={content} images={images} renderedOn={renderedOn()}>
          {children}
        </ClientLayout>
      </body>
    </html>
  );
}
