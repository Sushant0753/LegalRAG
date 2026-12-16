import "./globals.css";
import { ThemeProvider } from "@/contexts/ThemeContext";
export const metadata = {
  title: "LegalRAG · Indian law research",
  description: "Explore Indian legislation with page-level citations.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
