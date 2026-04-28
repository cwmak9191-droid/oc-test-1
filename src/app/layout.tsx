import { ClerkProvider } from '@clerk/nextjs';
import type { Metadata } from 'next';
import { PT_Serif, Inter } from 'next/font/google';
import './globals.css';

const ptSerif = PT_Serif({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-pt-serif',
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
});

export const metadata: Metadata = {
  title: 'AI Video Platform',
  description: 'AI-powered video production platform',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider
      appearance={{
        variables: {
          colorPrimary: '#000000',
          fontFamily: inter.style.fontFamily,
        },
      }}
    >
      <html lang="en">
        <body className={`${ptSerif.variable} ${inter.variable} font-sans antialiased`}>
          {children}
        </body>
      </html>
    </ClerkProvider>
  );
}