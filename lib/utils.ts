export function newId() {
  return crypto.randomUUID();
}

export function safeFileName(name: string) {
  return name.replace(/[^\w.\-() ]+/g, "_").slice(0, 160);
}

export function truncate(text: string, length: number) {
  return text.length <= length ? text : `${text.slice(0, length - 1)}…`;
}
