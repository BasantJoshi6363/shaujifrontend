const MAX_BYTES = 290 * 1024;

const toBlob = (c: HTMLCanvasElement, type: string, q?: number) =>
	new Promise<Blob | null>((resolve) => c.toBlob(resolve, type, q));

/**
 * Prepares a payment QR screenshot for upload: shrinks large photos and returns raw base64.
 * PNG is tried first because it keeps QR codes sharp; JPEG is the fallback for big screenshots.
 */
export async function imageFileToBase64(file: File): Promise<string> {
	if (!/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error('Choose a PNG, JPEG or WebP image.');
	const bmp = await createImageBitmap(file);
	const scale = Math.min(1, 700 / Math.max(bmp.width, bmp.height));
	const canvas = document.createElement('canvas');
	canvas.width = Math.max(1, Math.round(bmp.width * scale));
	canvas.height = Math.max(1, Math.round(bmp.height * scale));
	const ctx = canvas.getContext('2d');
	if (!ctx) throw new Error('Could not read the image.');
	ctx.fillStyle = '#fff';
	ctx.fillRect(0, 0, canvas.width, canvas.height);
	ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);

	let blob = await toBlob(canvas, 'image/png');
	for (const q of [0.92, 0.8, 0.65]) {
		if (blob && blob.size <= MAX_BYTES) break;
		blob = await toBlob(canvas, 'image/jpeg', q);
	}
	if (!blob || blob.size > MAX_BYTES) throw new Error('The image is too large. Use a smaller screenshot.');
	const url = await new Promise<string>((resolve, reject) => {
		const r = new FileReader();
		r.onload = () => resolve(r.result as string);
		r.onerror = () => reject(r.error);
		r.readAsDataURL(blob!);
	});
	return url.slice(url.indexOf(',') + 1);
}
