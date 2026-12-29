import React from "react";
import { Composition } from "remotion";
import { ConcreteShort, CONCRETE_FRAMES } from "./videos/concrete/Concrete";
import { Short3Video, SHORT3_FRAMES } from "./videos/short3/Concrete3";

// Composition id must be BridgeShort: scripts/bridge-stills.mjs selects by that id.
// Short #3 ("The Pigeon Mayor") registers as Short3; scripts/render-range.mjs selects it via COMPOSITION=Short3.
export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="BridgeShort"
      component={ConcreteShort}
      durationInFrames={CONCRETE_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="Short3"
      component={Short3Video}
      durationInFrames={SHORT3_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
  </>
);
