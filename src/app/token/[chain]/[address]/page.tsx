import type { Metadata } from "next";
import { View } from "./view";

type P = { params: Promise<{ chain: string; address: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { address } = await params;
  return { title: `Token ${decodeURIComponent(address).slice(0, 8)}…` };
}
export default async function Page({ params }: P) {
  const { chain, address } = await params;
  return <View chain={chain} address={decodeURIComponent(address)} />;
}
