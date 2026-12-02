/* Headline emphasis: wrap words in *asterisks* in content to set them in italic. */
const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function emphasize(text: string): string {
  return escapeHtml(text).replace(/\*(.+?)\*/g, '<em>$1</em>');
}
