import { notFound } from "next/navigation";

import { TopicPage, topicMetadata } from "@/components/topic-page";
import { getContent } from "@/content/vault";
import { floorPlanOf } from "@/entities/floor-plan";

interface Props {
  params: Promise<{ topic: string }>;
}

export const dynamicParams = false;

/** The Machine Room is the only page at the top level; its address is its file name. */
export const generateStaticParams = () => [
  { topic: getContent().machineRoom.id },
];

async function findMachineRoom({ params }: Props) {
  const { topic } = await params;
  const room = getContent().machineRoom;
  return topic === room.id ? room : notFound();
}

export const generateMetadata = async (props: Props) =>
  topicMetadata(await findMachineRoom(props), getContent().site.title);

export default async function MachineRoomPage(props: Props) {
  return (
    <TopicPage
      topic={await findMachineRoom(props)}
      plan={floorPlanOf(getContent())}
    />
  );
}
