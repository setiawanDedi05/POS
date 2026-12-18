export async function runVoiceSession(
  listen: () => Promise<string[]>,
  cancel: () => Promise<unknown>,
): Promise<string[]> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      listen(),
      new Promise<string[]>((_, reject) => {
        timer = setTimeout(() => {
          reject(
            new Error(
              'Pengenalan suara terlalu lama. Coba bicara lagi atau ketik produk secara manual.',
            ),
          );
          void cancel().catch(() => {});
        }, 30_000);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}
