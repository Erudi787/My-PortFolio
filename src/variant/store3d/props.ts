// Scanned CC0 props from Poly Haven (polyhaven.com) for the video store,
// textures resized to 512px WebP and meshes meshopt-compressed (same pipeline
// as the cafe's, see cafe3d/Prop.tsx). Files live in /public/models/store.
// Loaded through the cafe's <Prop>, which scales each to a target height.

export const STORE_MODELS = {
  tv: '/models/store/Television_01.glb',
  sofa: '/models/store/sofa_03.glb',
  register: '/models/store/CashRegister_01.glb',
  boombox: '/models/store/boombox.glb',
  deskLamp: '/models/store/desk_lamp_arm_01.glb',
  clock: '/models/store/wall_clock.glb',
  box: '/models/store/cardboard_box_01.glb',
  crate: '/models/store/wooden_crate_01.glb',
  basket: '/models/store/wicker_basket_01.glb',
} as const;
