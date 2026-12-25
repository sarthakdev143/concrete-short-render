import React from "react";
import { Composition } from "remotion";
import { ConcreteShort, CONCRETE_FRAMES } from "./videos/concrete/Concrete";

// Composition id must be BridgeShort: scripts/bridge-stills.mjs selects by that id.
export const RemotionRoot: React.FC = () => (
  <Composition
    id="BridgeShort"
    component={ConcreteShort}
    durationInFrames={CONCRETE_FRAMES}
    fps={30}
    width={1080}
    height={1920}
  />
);
