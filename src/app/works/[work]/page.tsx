import { notFound } from "next/navigation";

import { TopicPage, topicMetadata } from "@/components/topic-page";
import { works } from "@/entities/work";

interface Props {
  params: Promise<{ work: string }>;
}

export const dynamicParams = false;

export const generateStaticParams = () => works.map(({ id }) => ({ work: id }));

async function findWork({ params }: Props) {
  const { work: id } = await params;
  return works.find((work) => work.id === id) ?? notFound();
}

export const generateMetadata = async (props: Props) =>
  topicMetadata(await findWork(props));

export default async function WorkPage(props: Props) {
  return <TopicPage topic={await findWork(props)} />;
}
