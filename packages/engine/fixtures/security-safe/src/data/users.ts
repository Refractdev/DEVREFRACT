/** Safe ORM / parameterized patterns */
declare const prisma: {
  $queryRaw: (
    strings: TemplateStringsArray,
    ...values: unknown[]
  ) => Promise<unknown>;
};

export async function findUser(id: string) {
  return prisma.$queryRaw`SELECT * FROM users WHERE id = ${id}`;
}

export const STATIC_SQL = "SELECT * FROM users WHERE active = 1";
