// Showcase (presentation) page for judges. The real app lives at /app.
// The condensed display face is loaded here only, so /app never downloads it.
import { Archivo } from "next/font/google";
import { Showcase } from "@/components/showcase/Showcase";

const display = Archivo({ variable: "--font-sc", subsets: ["latin"], axes: ["wdth"] });

export default function Page() {
  return (
    <div className={display.variable}>
      <Showcase />
    </div>
  );
}
