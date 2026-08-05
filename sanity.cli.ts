import { defineCliConfig } from "sanity/cli";

import { dataset, projectId } from "./src/lib/sanity/env";

export default defineCliConfig({
  api: { projectId, dataset },
  // The Studio is served by Next at /studio, not deployed on its own.
  autoUpdates: false,
});
