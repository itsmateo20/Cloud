// app/layout.js
import fonts from "@/app/fonts";
import "@/public/styles/globals.css";

import { AuthProvider } from "@/context/AuthProvider";
import { LanguageProvider } from "@/context/LanguageProvider";
import { ToastProvider } from "@/components/app/ToastProvider";
import { getSiteUrl } from "@/lib/getSiteUrl";
import { withBasePath } from "@/lib/basePath";
import { DownloadManager } from "@/components/app/DownloadManager";
import { UploadManager } from "@/components/app/UploadManager";
import ThemeColorSync from "@/components/ThemeColorSync";

export async function generateMetadata() {
  const siteUrl = await getSiteUrl();

  return {
    metadataBase: new URL(siteUrl),
    robots: {
      index: false,
      follow: false,
      nocache: true,
      googleBot: {
        index: false,
        follow: false,
        noimageindex: true,
        'max-video-preview': -1,
        'max-image-preview': 'none',
        'max-snippet': -1,
      },
    },
    icons: {
      icon: withBasePath("/assets/logo/rounded-512x512.png"),
      apple: withBasePath("/assets/logo/rounded-512x512.png"),
      shortcut: withBasePath("/assets/logo/512x512.png"),
    },
    title: "Home | Cloud Storage App",
    description: "The Cloud Storage App is a web-based application designed for users to store and manage their files and folders in the cloud. It offers a convenient way to organize, upload, download, and delete files and folders, making it easy to access your data from anywhere.",
    keywords: "cloud, storage, cloudstorage, file management, online storage, secure storage",
    authors: [{ name: "itsmateo20 (Mateusz Starkiewicz)", url: "https://github.com/itsmateo20/Cloud" }],
    creator: "itsmateo20",
    publisher: "itsmateo20",
    other: {
      copyright: "itsmateo20 (Mateusz Starkiewicz)",
      source: "https://github.com/itsmateo20/Cloud"
    },
    category: "Technology",
    alternates: {
      canonical: siteUrl,
    },
    openGraph: {
      title: "Home | Cloud Storage App",
      description: "The Cloud Storage App is a web-based application designed for users to store and manage their files and folders in the cloud. It offers a convenient way to organize, upload, download, and delete files and folders, making it easy to access your data from anywhere.",
      url: siteUrl,
      siteName: "Cloud Storage App",
      images: [
        {
          url: `${siteUrl}/assets/logo/thumbnail.png`,
          width: 1200,
          height: 630,
          alt: "Cloud Storage App - Secure File Management",
          type: "image/png",
        },
      ],
      locale: "en_GB",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: "Home | Cloud Storage App",
      description: "The Cloud Storage App is a web-based application designed for users to store and manage their files and folders in the cloud. It offers a convenient way to organize, upload, download, and delete files and folders, making it easy to access your data from anywhere.",
      creator: "@itsmateo20",
      site: "@itsmateo20",
      images: [
        {
          url: `${siteUrl}/assets/logo/thumbnail.png`,
          alt: "Cloud Storage App - Secure File Management",
        }
      ],
    },
  };
}

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#141414",
};

export default async function RootLayout({ children }) {
  return (
    <html lang="en-GB" className={fonts.join(' ')}>
      <body>
        <ThemeColorSync />
        <AuthProvider>
          <LanguageProvider>
            <ToastProvider>
              {children}
              <DownloadManager />
              <UploadManager />
            </ToastProvider>
          </LanguageProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
