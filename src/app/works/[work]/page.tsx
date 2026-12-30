import { notFound } from "next/navigation";

import { TopicPage, topicMetadata } from "@/components/topic-page";
import { getContent, worksOf } from "@/content/vault";
import { floorPlanOf } from "@/entities/floor-plan";

interface Props {
  params: Promise<{ work: string }>;
}

export const dynamicParams = false;

export const generateStaticParams = () =>
  worksOf(getContent()).map(({ id }) => ({ work: id }));

async function findWork({ params }: Props) {
  const { work: id } = await params;
  return worksOf(getContent()).find((work) => work.id === id) ?? notFound();
}

export const generateMetadata = async (props: Props) =>
  topicMetadata(await findWork(props), getContent().site.title);

export default async function WorkPage(props: Props) {
  return (
    <TopicPage topic={await findWork(props)} plan={floorPlanOf(getContent())} />
  );
}
