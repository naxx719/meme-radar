import { Suspense } from "react";
import type { Metadata } from "next";
import { View } from "./view";
export const metadata: Metadata = { title: "Token Explorer" };
export default function Page() {
  return (
    <Suspense>
      <View />
    </Suspense>
  );
}
