import "server-only"

const defaultOrigins = [
  "http://localhost:3000",
  "https://mentor-lagbe-client-one.vercel.app",
  "https://mentorlagbeimam.vercel.app",
]

// Exact frontend origins allowed for authentication and checkout redirects.
export const allowedOrigins = (process.env.BETTER_AUTH_TRUSTED_ORIGINS
  ? process.env.BETTER_AUTH_TRUSTED_ORIGINS.split(",")
  : defaultOrigins
).map((value) => {
  const origin = value.trim()
  const url = new URL(origin)
  if (
    url.origin !== origin ||
    (url.protocol !== "https:" && origin !== "http://localhost:3000")
  ) {
    throw new Error("BETTER_AUTH_TRUSTED_ORIGINS must contain exact HTTPS origins or http://localhost:3000.")
  }
  return origin
})

// Better Auth validates the request host against these exact hosts.
export const allowedHosts = allowedOrigins.map((origin) => new URL(origin).host)
