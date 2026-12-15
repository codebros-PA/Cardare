/** Converte imagens selecionadas em JPEG otimizado para envio e armazenamento no projeto.
 * Limita dimensões e peso para evitar imagens enormes dentro do banco/localStorage.
 */
export async function imageFileToDataUrl(file: File, maxBytes = 700 * 1024): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Selecione um arquivo de imagem válido.');
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler a imagem.'));
    reader.onload = () => resolve(String(reader.result || ''));
    reader.readAsDataURL(file);
  });
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Arquivo de imagem inválido.'));
    img.src = dataUrl;
  });
  const canvas = document.createElement('canvas');
  const scale = Math.min(1, 1400 / Math.max(image.width, image.height));
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Não foi possível processar a imagem neste navegador.');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  let quality = 0.84;
  let output = canvas.toDataURL('image/jpeg', quality);
  while (output.length * 0.75 > maxBytes && quality > 0.42) {
    quality -= 0.08;
    output = canvas.toDataURL('image/jpeg', quality);
  }
  if (output.length * 0.75 > maxBytes) throw new Error('Imagem muito grande. Escolha uma foto menor.');
  return output;
}

export async function proofFileToDataUrl(file: File, maxBytes = 2 * 1024 * 1024): Promise<string> {
  const allowed = file.type.startsWith('image/') || file.type === 'application/pdf';
  if (!allowed) throw new Error('Envie uma imagem ou um arquivo PDF.');
  if (file.size > maxBytes) throw new Error('O comprovante deve ter no máximo 2 MB.');
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler o comprovante.'));
    reader.onload = () => resolve(String(reader.result || ''));
    reader.readAsDataURL(file);
  });
}
