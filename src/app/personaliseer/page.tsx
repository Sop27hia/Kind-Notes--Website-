import type { Metadata } from "next";
import Editor from "@/components/editor/Editor";
import { TEMPLATE } from "@/lib/template-spec";

export const metadata: Metadata = {
  title: "Personaliseer je Birthday Magazine — Kind Notes",
  description:
    "Zet je eigen foto's en woorden rechtstreeks op de pagina's van het Birthday Magazine, en zie meteen hoe het gedrukte magazine eruit komt te zien.",
};

export default function PersonalizePage() {
  // Every page goes to the client: the add-on blocks can be switched on and
  // off while editing, so the pages they bring have to be there already.
  return <Editor pages={TEMPLATE.pages} />;
}
