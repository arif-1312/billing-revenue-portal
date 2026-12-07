import "./lib/load-env"
import { prisma } from "./lib/prisma"

async function main() {
  console.log(JSON.stringify({
    companies: await prisma.company.findMany({ select: { id: true, name: true, companyCode: true, status: true, isActive: true } }),
    users: await prisma.user.findMany({ select: { username: true, email: true, status: true, role: { select: { name: true, isSystem: true } }, companyMemberships: { select: { status: true, company: { select: { name: true } } } } } }),
    roles: await prisma.role.findMany({ select: { name: true, status: true, isSystem: true, _count: { select: { roleModules: true } } } }),
    orders: await prisma.purchaseOrder.groupBy({ by: ["companyId"], _count: true }),
    customers: await prisma.customer.groupBy({ by: ["companyId"], _count: true }),
    vendors: await prisma.vendor.groupBy({ by: ["companyId"], _count: true }),
    credits: await prisma.creditNote.groupBy({ by: ["companyId"], _count: true }),
    creditNames: await prisma.creditNote.groupBy({ by: ["customerName"], _count: true }),
    customerNames: await prisma.customer.findMany({ select: { companyName: true, firstName: true, lastName: true, company: { select: { name: true } } } }),
  }, null, 2))
}
main().finally(() => prisma.$disconnect())
