import './globals.css'
import { Inter } from 'next/font/google'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })

export const metadata = {
  title: { default: 'Banguissa Cargo Logistics', template: '%s | Banguissa' },
  description: 'The premium industrial gateway for global cargo logistics and real-time enterprise supply chain management.',
  keywords: ['cargo', 'logistics', 'shipping', 'freight', 'China Africa trade'],
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={inter.variable}>
      <body>{children}</body>
    </html>
  )
}
