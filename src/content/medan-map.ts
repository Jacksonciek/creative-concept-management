/**
 * The places on the home map of Medan (owner point 19) and the real road routes from each mall to
 * the office. Road geometry (c) OpenStreetMap contributors, ODbL: the credit on the map must stay.
 * Same coordinate system as public/map/medan-streets.svg (viewBox -620 -560 1240 1120): 1 unit =
 * 4 m, y down, centred between the four places.
 */
export const MEDAN_PLACES = {"centrePoint":[100,-173],"sunPlaza":[-161,92],"deliPark":[-82,-237],"office":[126,254]} as const;

export const MEDAN_ROUTES = {
  "centrePoint": "M100 -173l-20 8l13 32l2 3l13 8l54 126l23 60l14 24l-34 14l-40 26l-24 5l-18 8l4 20l2 39l-8 5l3 4l-21 13l10 23l-3 2l4 4l65 -1l-13 4",
  "sunPlaza": "M-161 92l-18 -1l3 -41l20 2l52 2l25 0l15 -2l34 50l6 32l2 23l6 31l3 7l6 7l6 3l4 0l20 -17l12 16l8 16l12 33l15 -6l4 4l65 -1l-13 4",
  "deliPark": "M-82 -237l-11 -20l15 -6l26 -20l26 73l8 20l3 4l21 59l14 36l12 24l8 17l42 65l26 50l32 53l-17 11l-22 4l-18 8l4 20l2 39l-8 5l3 4l-21 13l10 23l-3 2l3 4l66 -1l-13 4"
} as const;
