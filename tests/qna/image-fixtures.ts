// Deterministic synthetic 2x2 RGB pixels; PNG/JPEG generated with the repository's
// locked sharp and independently rendered by the production browser suite.
export const png = new Uint8Array(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAEklEQVQImWPQyNunkbePAUIBACLmBVGqouNTAAAAAElFTkSuQmCC", "base64"));
export const jpeg = new Uint8Array(Buffer.from("/9j/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAACAAIDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAb/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFAEBAAAAAAAAAAAAAAAAAAAABv/EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AJcA7D3/2Q==", "base64"));
const corrupt = png.slice(); corrupt[Math.floor(corrupt.length * 0.8)] ^= 255;
export const invalidImages = [
  { name: "reviewer's exact eight-byte PNG signature", bytes: new Uint8Array([137,80,78,71,13,10,26,10]), mimeType: "image/png" },
  { name: "plausible truncated PNG pixel payload", bytes: png.slice(0, -20), mimeType: "image/png" },
  { name: "JPEG initial markers without an image", bytes: new Uint8Array([255,216,255]), mimeType: "image/jpeg" },
  { name: "JPEG metadata with truncated entropy/end marker", bytes: jpeg.slice(0, -2), mimeType: "image/jpeg" },
  { name: "PNG declared as JPEG", bytes: png, mimeType: "image/jpeg" },
  { name: "JPEG declared as PNG", bytes: jpeg, mimeType: "image/png" },
  { name: "corrupt PNG payload with valid signature/IHDR", bytes: corrupt, mimeType: "image/png" },
  { name: "random bytes declared as PNG", bytes: new Uint8Array([1,2,3,4,5,6,7,8]), mimeType: "image/png" },
  { name: "SVG declared as PNG", bytes: new TextEncoder().encode('<svg onload="alert(1)"></svg>'), mimeType: "image/png" },
] as const;
