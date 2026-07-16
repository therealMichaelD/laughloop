import { LaughLoopClient } from "@/components/LaughLoopClient";
import { getGemmaModel } from "@/lib/server/gemma";
import { listGoldenCaseCatalog } from "@/lib/server/golden-cases";

export default function Home() {
  return (
    <LaughLoopClient
      model={getGemmaModel()}
      initialMode={process.env.DEMO_MODE === "true" ? "demo" : "live"}
      goldenCases={listGoldenCaseCatalog()}
    />
  );
}
