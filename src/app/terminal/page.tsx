import { Suspense } from "react";
import type { Metadata } from "next";
import { View } from "./view";
export const metadata: Metadata = { title: "AI Trading Terminal" };
export default function Page() {
  return (
    <Suspense>
      <View />
    </Suspense>
  );
}
