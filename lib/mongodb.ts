import "server-only"

import { MongoClient, type Db } from "mongodb"

const DB_NAME = "MentorLagbeDB"

type MongoState = { client?: MongoClient }

// Keep the state on globalThis so Next.js dev hot reloads and repeated module
// evaluation reuse one client instead of opening a new connection pool each time.
const globalState = globalThis as typeof globalThis & { __mentorLagbeMongo?: MongoState }
const state: MongoState = (globalState.__mentorLagbeMongo ??= {})

/** Creates a MongoDB client that discards itself from the cache once its topology closes. */
function createClient(): MongoClient {
  const uri = process.env.MONGODB_URI
  if (!uri) throw new Error("MONGODB_URI is not set.")

  const client = new MongoClient(uri, {
    maxIdleTimeMS: 60_000,
    serverSelectionTimeoutMS: 10_000,
  })

  const discard = () => {
    // Only drop the cache if it still points at this client.
    if (state.client === client) state.client = undefined
  }
  client.on("topologyClosed", discard)
  client.on("close", discard)

  return client
}

/** Returns the live MongoDB client, creating a new one if the previous connection was closed. */
export function getMongoClient(): MongoClient {
  return (state.client ??= createClient())
}

/** Returns the application database from the live client. */
export function getDb(): Db {
  return getMongoClient().db(DB_NAME)
}

/**
 * Wraps a getter in a Proxy that resolves the target on every access. Long-lived
 * consumers (like the Better Auth adapter) then always use the current client,
 * even after a closed connection has been replaced.
 */
function lazyProxy<T extends object>(resolve: () => T): T {
  return new Proxy({} as T, {
    get(_, prop) {
      const target = resolve()
      const value = Reflect.get(target, prop, target)
      return typeof value === "function" ? value.bind(target) : value
    },
    has: (_, prop) => Reflect.has(resolve(), prop),
  })
}

/** Self-healing client for adapters that keep a reference to it. */
export const mongoClient = lazyProxy<MongoClient>(getMongoClient)

/** Self-healing database handle that always targets the live client. */
export const db = lazyProxy<Db>(getDb)
