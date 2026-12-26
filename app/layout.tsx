import '@fontsource-variable/inter/index.css';
import '@fontsource-variable/space-grotesk/index.css';
import '@fontsource-variable/jetbrains-mono/index.css';
import './style.css';
export const metadata = {
  title: 'VOLTERRA 3D • Energy Command Centre',
  description: 'Visualize. Simulate. Engineer the Future of Energy.',
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
