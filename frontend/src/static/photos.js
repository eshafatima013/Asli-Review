// Static demo: photos stay inline as data URLs (no S3).
export async function savePhoto(_orderId, dataUrl) { return { photoUrl: dataUrl, photoKey: null }; }
export async function photoUrlFor() { return null; }
export async function readPhoto() { return null; }
