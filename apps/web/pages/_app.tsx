// apps/web/pages/_app.tsx
import '../styles/cert-theme.css'
import type { AppProps } from 'next/app'

export default function App({ Component, pageProps }: AppProps) {
  return <Component {...pageProps} />
}
