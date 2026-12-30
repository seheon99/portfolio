import { TopicPage, topicMetadata } from "@/components/topic-page";
import { getContent } from "@/content/vault";
import { floorPlanOf } from "@/entities/floor-plan";

const content = getContent();

export const metadata = topicMetadata(content.machineRoom, content.site.title);

export default function MachineRoomPage() {
  return <TopicPage topic={content.machineRoom} plan={floorPlanOf(content)} />;
}
