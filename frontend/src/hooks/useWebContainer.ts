import { useEffect, useState } from "react";
import { WebContainer } from "@webcontainer/api";

let webcontainerPromise: Promise<WebContainer> | null = null;

export function useWebContainer() {
  const [webcontainerInstance, setWebcontainerInstance] =
    useState<WebContainer>();
  const [error, setError] = useState<Error>();

  useEffect(() => {
    if (!webcontainerPromise) {
      console.log(
        "useWebContainer: No instance found. Booting WebContainer singleton..."
      );
      webcontainerPromise = WebContainer.boot().catch((err) => {
        console.error("useWebContainer: WebContainer boot failed:", err);
        webcontainerPromise = null;
        throw err;
      });
    } else {
      console.log(
        "useWebContainer: Existing promise found. Waiting for resolution..."
      );
    }

    webcontainerPromise
      .then((instance) => {
        console.log("useWebContainer: WebContainer instance ready.");
        setWebcontainerInstance(instance);
      })
      .catch((err) => {
        console.error("useWebContainer: WebContainer promise rejected:", err);
        setError(err);
      });
  }, []);

  return { webcontainerInstance, error };
}
