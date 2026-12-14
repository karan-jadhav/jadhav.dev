// The website requests only the clips it needs. The portable build supplies
// the same paths as inline MP3s so it also works with file:// URLs.
export async function recording(path, embedded, signal) {
  const base64 = embedded?.[path];
  if (base64) return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)).buffer;
  const response = await fetch("/sounds/" + path + ".mp3", { signal });
  if (!response.ok) throw Error("Missing recording " + path);
  return response.arrayBuffer();
}
