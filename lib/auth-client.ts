import { createAuthClient } from "better-auth/react"
import {
  inferAdditionalFields,
  adminClient,
  jwtClient
} from "better-auth/client/plugins"

import type { auth } from "@/lib/auth"

export const authClient = createAuthClient({
  baseURL: typeof window === "undefined" ? undefined : window.location.origin,
  plugins: [
    inferAdditionalFields<typeof auth>(),
    adminClient(),
    jwtClient(),

  ],
})

export const { signIn, signUp, signOut, useSession } = authClient
