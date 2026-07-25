/** String-built SQL — injection risk */
export function findUser(id: string): string {
  return "SELECT * FROM users WHERE id=" + id;
}

export function search(name: string): string {
  return `SELECT * FROM users WHERE name = '${name}'`;
}
