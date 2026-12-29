import { Inter, Noto_Sans_Bengali } from 'next/font/google';
import '../styles/globals.css';

const inter = Inter({ variable: '--font-inter', subsets: ['latin'], display: 'swap' });
const bengali = Noto_Sans_Bengali({ variable: '--font-bengali', subsets: ['bengali'], display: 'swap' });

export const metadata = {
  title: 'InterioSync — Interior Studio Operations',
  description: 'One shared record per project — from proposal to after-sales.',
};

export const viewport = { themeColor: '#20372D' };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${inter.variable} ${bengali.variable} h-full`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
