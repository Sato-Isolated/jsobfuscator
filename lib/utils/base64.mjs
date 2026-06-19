export function encodeBase64(value) {
  return Buffer.from(value, 'utf8').toString('base64');
}
