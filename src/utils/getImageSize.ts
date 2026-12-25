/** Reads the natural dimensions of an image URL. */
export function getImageSize(
  url: string,
  callback: (width: number, height: number) => void,
  onError?: () => void,
): void {
  const image = document.createElement('img');
  image.onload = () => callback(image.naturalWidth || image.width, image.naturalHeight || image.height);
  if (onError) image.onerror = onError;
  image.src = url;
}
