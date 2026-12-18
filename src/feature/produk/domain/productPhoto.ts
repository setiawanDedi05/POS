export const MAX_PRODUCT_PHOTO_LENGTH = 133359;

export function validateProductPhoto(photo: string) {
  if (photo === '') {
    return;
  }
  if (
    photo.length > MAX_PRODUCT_PHOTO_LENGTH ||
    !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(photo)
  ) {
    throw new Error('Foto produk harus data JPEG base64 yang valid, maksimal 100 KB.');
  }
}
