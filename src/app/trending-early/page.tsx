import { Suspense } from "react";
import type { Metadata } from "next";
import { View } from "./view";
export const metadata: Metadata = { title: "Trending Early" };
export default function Page() {
  return (
    <Suspense>
      <View />
    </Suspense>
  );
}
