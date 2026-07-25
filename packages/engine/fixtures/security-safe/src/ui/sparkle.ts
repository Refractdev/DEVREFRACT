/** Math.random for UI — must not fire weak_cryptography */
export function sparkleOpacity(): number {
  return Math.random();
}

export function pickColor(): string {
  const colors = ["#111", "#222", "#333"];
  return colors[Math.floor(Math.random() * colors.length)]!;
}
