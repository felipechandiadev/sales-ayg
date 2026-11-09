/**
 * Loads a protected media file for display in <img> or <iframe>.
 *
 * Browsers do not send the Authorization header for those tags, so the file is
 * fetched with the session token and exposed as a local object URL. Callers must
 * revoke the URL with URL.revokeObjectURL when they no longer need it.
 */
export async function fetchMediaObjectUrl(url: string, accessToken: string): Promise<string> {
  const response = await fetch(url, {
    method: 'GET',
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!response.ok) {
    throw new Error(`No se pudo cargar el archivo (${response.status})`);
  }
  return URL.createObjectURL(await response.blob());
}
