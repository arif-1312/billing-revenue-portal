import "./lib/load-env"
import { randomBytes } from "node:crypto"
import { hashPassword } from "./lib/password"
import { prisma } from "./lib/prisma"

async function main() {
  const entries = [
    { company: "SY Associates", username: "sy.admin", email: "sy.admin@example.invalid" },
    { company: "Technosys", username: "technosys.admin", email: "technosys.admin@example.invalid" },
  ]
  const role = await prisma.role.findUniqueOrThrow({ where: { name: "Admin" } })
  if (!role.isSystem || role.status !== "ACTIVE") throw new Error("The Admin role is not active.")
  const accounts = await Promise.all(entries.map(async (entry) => {
    const companies = await prisma.company.findMany({ where: { name: entry.company, status: "ACTIVE", isActive: true } })
    if (companies.length !== 1) throw new Error(`Expected exactly one active company named ${entry.company}.`)
    const existing = await prisma.user.findFirst({ where: { OR: [{ username: entry.username }, { email: entry.email }] } })
    if (existing) throw new Error(`Account already exists for ${entry.username}; no accounts were created.`)
    const password = randomBytes(18).toString("base64url")
    return { ...entry, companyId: companies[0].id, password, hash: await hashPassword(password) }
  }))
  await prisma.$transaction(async (tx) => {
    for (const account of accounts) {
      const user = await tx.user.create({ data: { username: account.username, email: account.email, password: account.hash, firstName: account.company, lastName: "Admin", roleId: role.id } })
      await tx.userCompany.create({ data: { userId: user.id, companyId: account.companyId, roleId: role.id } })
    }
  })
  for (const account of accounts) console.log(`${account.company}: ${account.username} / ${account.password}`)
}
main().catch((error) => { console.error(error); process.exitCode = 1 }).finally(() => prisma.$disconnect())
