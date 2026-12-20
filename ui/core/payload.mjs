/** Zero-dependency Play payload version & parser for lean browser runtimes. */
export const PAYLOAD_VERSION = 1;

export function readPayload(source) {
  try {
    const value = JSON.parse(String(source).trim());
    if (!value || value.v !== PAYLOAD_VERSION || !value.root) return null;
    return value;
  } catch {
    return null;
  }
}
