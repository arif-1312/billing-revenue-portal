import "./lib/load-env"
import bcrypt from "bcrypt"
import { prisma } from "./lib/prisma"

async function main() {
  for (const [username, password, companyName] of [
    ["sy.admin", "JVMTsAkAFQZAN00hUnsXfGmL", "SY Associates"],
    ["technosys.admin", "ZnLvbxA3ytZ1iaIjRhgJvjV5", "Technosys"],
  ]) {
    const user = await prisma.user.findUniqueOrThrow({ where: { username }, include: { companyMemberships: { include: { company: true, role: true } } } })
    if (!await bcrypt.compare(password, user.password) || user.status !== "ACTIVE" || user.companyMemberships.length !== 1 || user.companyMemberships[0].company.name !== companyName || user.companyMemberships[0].status !== "ACTIVE" || user.companyMemberships[0].role.name !== "Admin") throw new Error(`Verification failed for ${username}`)
    console.log(`${username}: password and exclusive company membership verified`)
  }
}
main().catch((error) => { console.error(error); process.exitCode = 1 }).finally(() => prisma.$disconnect())
