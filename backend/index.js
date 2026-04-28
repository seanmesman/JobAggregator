import { prisma } from './db.js'

try {
  await prisma.user.upsert({
    where: { email: "john@example.com" },
    update: {},
    create: {
      email: "john@example.com",
      password: "hashed_password",
      name: "John Doe",
      skills: ["JavaScript", "Node.js"],
      bio: "Développeur fullstack",
      role: "user",
    }
  })
  console.log("User John Doe ensured in database")
} catch (error) {
  console.error("Error creating user:", error)
}
