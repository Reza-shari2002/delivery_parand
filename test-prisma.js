const prisma = require("./src/config/db");

console.log("1. typeof prisma:", typeof prisma);
console.log("2. prisma keys:", Object.keys(prisma).slice(0, 10));
console.log("3. prisma.requests exists?", !!prisma.requests);
console.log("4. typeof prisma.requests:", typeof prisma.requests);

if (prisma.requests) {
  console.log("5. prisma.requests.findMany exists?", typeof prisma.requests.findMany);
}

console.log("\n✅ Prisma client loaded successfully!");
process.exit(0);
