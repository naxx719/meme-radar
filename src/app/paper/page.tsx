import { Suspense } from "react";
import type { Metadata } from "next";
import { View } from "./view";
export const metadata: Metadata = { title: "Paper Trading" };
export default function Page() {
  return (
    <Suspense>
      <View />
    </Suspense>
  );
}
