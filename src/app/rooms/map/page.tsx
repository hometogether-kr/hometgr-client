import { RoomMapPage } from "@/pages-layer/room-map";
import { SiteLayout } from "@/widgets/site-layout";

export default function Page() {
  return (
    <SiteLayout background="white" showFooter={false} contentClassName="min-h-0">
      <RoomMapPage />
    </SiteLayout>
  );
}
