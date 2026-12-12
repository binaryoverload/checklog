import { drizzleAdapter } from "@better-auth/drizzle-adapter"
import { betterAuth } from "better-auth"
import { admin, organization } from "better-auth/plugins"
import { eq } from "drizzle-orm"

import { users } from "@/db/auth-schema.ts"
import { db } from "@/db/index.ts"
import { platformAccessControl, platformRoles, platformAdminRoleName, orgRoles, orgAccessControl } from "@checklog/shared/auth"
import { organizationTypes } from "@checklog/shared/domain"
import { typeIdForModel } from "@checklog/shared/utils"

import { config } from "./config.ts"

export const auth = betterAuth({
  secret: config.BETTER_AUTH_SECRET,
  baseURL: config.PUBLIC_URL,
  basePath: "/api/auth",
  emailAndPassword: {
    enabled: true,
    revokeSessionsOnPasswordReset: true,
  },
  rateLimit: {
    storage: "database",
  },
  database: drizzleAdapter(db, {
    provider: "pg",
    usePlural: true,
    // Endpoints that write several rows, such as sign-up, do it in one transaction
    transaction: true,
  }),
  plugins: [
    admin({
      ac: platformAccessControl,
      roles: platformRoles,
      defaultRole: "user",
      adminRoles: [platformAdminRoleName],
      bannedUserMessage: "Your account has been banned from Checklog",
    }),
    organization({
      ac: orgAccessControl,
      roles: orgRoles,
      creatorRole: "owner",
      disableOrganizationDeletion: true,
      // Receiving an invite effectively verifies email
      requireEmailVerificationOnInvitation: false,
      teams: {
        enabled: true,
      },
      organizationHooks: {
        afterAcceptInvitation: async ({ user }) => {
          if (user.emailVerified) return
          await db.update(users)
            .set({ emailVerified: true })
            .where(eq(users.id, user.id))
        },
      },
      schema: {
        organization: {
          additionalFields: {
            accountType: {
              type: [...organizationTypes],
              required: true,
              input: false,
              defaultValue: "personal",
            },
            deletedAt: {
              type: "date",
              required: false,
              input: false,
            },
            deletedBy: {
              type: "string",
              required: false,
              input: false,
              references: {
                model: "user",
                field: "id",
                onDelete: "set null",
              },
            },
            purgeAfter: {
              type: "date",
              required: false,
              input: false,
              index: true,
            },
          },
        },
      },
    }),
  ],
  user: {
    additionalFields: {
      managedByOrganizationId: {
        type: "string",
        required: false,
        input: false,
        references: { model: "organization", field: "id", onDelete: "restrict" },
      },
    },
  },
  advanced: {
    trustedProxyHeaders: true,
    ipAddress: {
      trustedProxies: [
        "10.0.0.0/8",
        "172.16.0.0/12",
        "192.168.0.0/16",
        "127.0.0.0/8",
        "::1/128",
        "fc00::/7",
      ],
    },
    database: {
      generateId: ({ model }) => typeIdForModel(model).toString(),
    },
  },
})
