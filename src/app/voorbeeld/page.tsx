import type { Metadata } from "next";
import Preview from "@/components/editor/Preview";
import { TEMPLATE } from "@/lib/template-spec";

export const metadata: Metadata = {
  title: "Je magazine, zoals het gedrukt wordt — Kind Notes",
};

export default function PreviewPage() {
  return <Preview pages={TEMPLATE.pages} />;
}
