import { api, ApiClientError } from './api';

export const MAX_PHOTOS = 5;

// A photo that is still only on the phone (not yet a web address).
const isLocal = (uri: string) => !/^https?:/i.test(uri);

// As on the website, the file goes straight to Cloudinary and our API only
// signs the request. XMLHttpRequest is used because it can send a file by its
// uri, which Expo's fetch cannot.
async function uploadPhoto(uri: string): Promise<string> {
  const { timestamp, signature, apiKey, cloudName, folder, allowedFormats } = await api.getUploadSignature();

  const extension = uri.split('.').pop()?.toLowerCase();
  const type = extension === 'png' ? 'image/png' : extension === 'webp' ? 'image/webp' : 'image/jpeg';

  const form = new FormData();
  form.append('file', { uri, type, name: uri.split('/').pop() ?? 'photo.jpg' } as unknown as Blob);
  form.append('api_key', apiKey);
  form.append('timestamp', String(timestamp));
  form.append('signature', signature);
  form.append('folder', folder);
  // Part of what the API signed, so it has to be sent exactly as given.
  if (allowedFormats) form.append('allowed_formats', allowedFormats);

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const fail = (message: string) => reject(new ApiClientError(message, xhr.status));
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`);
    xhr.timeout = 90_000;
    xhr.onload = () => {
      try {
        const body = JSON.parse(xhr.responseText);
        if (xhr.status < 300) return resolve(body.secure_url as string);
        fail(body.error?.message ?? 'Photo upload failed');
      } catch {
        fail('Photo upload failed');
      }
    };
    xhr.onerror = () => fail('Photo upload failed. Check your internet connection and try again.');
    xhr.ontimeout = () => fail('Photo upload took too long. Try again on a stronger connection.');
    xhr.send(form);
  });
}

// Uploads the photos still on the phone, one at a time, and returns every
// photo as a web address in the same order. `onUploaded` records each one as it
// lands, so a retry after a failure doesn't send it again.
export async function uploadPhotos(
  photos: string[],
  onProgress: (current: number, total: number) => void,
  onUploaded: (local: string, url: string) => void,
): Promise<string[]> {
  const total = photos.filter(isLocal).length;
  const result: string[] = [];
  let current = 0;
  for (const photo of photos) {
    if (!isLocal(photo)) {
      result.push(photo);
      continue;
    }
    onProgress(++current, total);
    const url = await uploadPhoto(photo);
    onUploaded(photo, url);
    result.push(url);
  }
  return result;
}
