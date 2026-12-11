// Minimal node:crypto stand-in for the browser demo (randomBytes only).
function randomBytes(n) {
  const b = crypto.getRandomValues(new Uint8Array(n));
  return {
    toString(enc) {
      if (enc === 'hex') return [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
      const s = btoa(String.fromCharCode(...b));
      return enc === 'base64url' ? s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : s;
    },
  };
}
export default { randomBytes };
export { randomBytes };
