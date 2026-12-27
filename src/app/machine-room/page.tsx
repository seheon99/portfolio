import { TopicPage, topicMetadata } from "@/components/topic-page";
import { machineRoom } from "@/entities/work";

export const metadata = topicMetadata(machineRoom);

export default function MachineRoomPage() {
  return <TopicPage topic={machineRoom} />;
}
