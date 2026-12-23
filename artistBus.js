// Ijrochi sahifasini istalgan joydan ochish uchun kichik "ko'prik"
let handler = null;
export const setArtistHandler = (f) => {
  handler = f;
};
export const openArtist = (name) => {
  if (handler && name) handler(name);
};
export const artistKey = (n) => (n || "").trim().toLowerCase();
