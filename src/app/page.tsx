import { HomeView } from "@/components/home-view";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <HomeView />
      <SiteFooter />
    </div>
  );
}
