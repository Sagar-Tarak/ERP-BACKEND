import { hashPassword } from "better-auth/crypto";
import { and, asc, count, desc, eq } from "drizzle-orm";
import { db } from "../../db";
import { accounts, users } from "../../db/schema/auth";
import { subscriptions, plans } from "../../db/schema/platform";
import {
  companies,
  companyInvitations,
  companyUsers,
} from "../../db/schema/tenants";
import { AppError } from "../../shared/http/errors";
import { recordAuditLog } from "../platform/platform.service";
import { seedDefaultAccountingSetup } from "./accounting-settings.service";
import type {
  CreateCompanyInput,
  CreateCompanyUserInput,
  CreateInvitationInput,
  UpdateCompanyInput,
  UpdateMemberInput,
} from "./companies.schema";

export async function listAllCompanies() {
  return db.select().from(companies).orderBy(asc(companies.name));
}

export async function getPlatformStats() {
  const [companyCounts] = await db
    .select({
      totalCompanies: count(),
    })
    .from(companies);

  const [activeCounts] = await db
    .select({ count: count() })
    .from(companies)
    .where(eq(companies.isActive, true));

  const [userCounts] = await db.select({ count: count() }).from(users);

  const [pendingInviteCounts] = await db
    .select({ count: count() })
    .from(companyInvitations)
    .where(eq(companyInvitations.status, "pending"));

  const recentCompanies = await db
    .select()
    .from(companies)
    .orderBy(desc(companies.createdAt))
    .limit(5);

  const totalCompanies = companyCounts?.totalCompanies ?? 0;
  const activeCompanies = activeCounts?.count ?? 0;

  return {
    totalCompanies,
    activeCompanies,
    suspendedCompanies: Math.max(0, totalCompanies - activeCompanies),
    totalUsers: userCounts?.count ?? 0,
    pendingInvitations: pendingInviteCounts?.count ?? 0,
    recentCompanies,
  };
}

export async function listUserCompanies(userId: string) {
  return db
    .select({
      company: companies,
      role: companyUsers.role,
      joinedAt: companyUsers.joinedAt,
    })
    .from(companyUsers)
    .innerJoin(companies, eq(companies.id, companyUsers.companyId))
    .where(
      and(
        eq(companyUsers.userId, userId),
        eq(companyUsers.isActive, true),
        eq(companies.isActive, true)
      )
    )
    .orderBy(asc(companies.name));
}

export async function createCompany(userId: string, data: CreateCompanyInput) {
  const [existing] = await db
    .select({ id: companies.id })
    .from(companies)
    .where(eq(companies.slug, data.slug))
    .limit(1);

  if (existing) {
    throw AppError.conflict(`Company slug '${data.slug}' is already taken`);
  }

  const companyId = crypto.randomUUID();

  return db.transaction(async (tx) => {
    const [company] = await tx
      .insert(companies)
      .values({
        id: companyId,
        ...data,
      })
      .returning();

    await tx.insert(companyUsers).values({
      id: crypto.randomUUID(),
      companyId,
      userId,
      role: "owner",
      isActive: true,
    });

    await seedDefaultAccountingSetup(companyId, userId, tx);

    return company;
  });
}

export async function getCompanyById(companyId: string) {
  const [company] = await db
    .select()
    .from(companies)
    .where(eq(companies.id, companyId))
    .limit(1);

  if (!company) throw AppError.notFound("Company not found");
  return company;
}

export async function updateCompany(
  companyId: string,
  data: UpdateCompanyInput
) {
  const [updated] = await db
    .update(companies)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(companies.id, companyId))
    .returning();

  if (!updated) throw AppError.notFound("Company not found");
  return updated;
}

export async function setCompanyStatus(companyId: string, isActive: boolean) {
  const [updated] = await db
    .update(companies)
    .set({ isActive, updatedAt: new Date() })
    .where(eq(companies.id, companyId))
    .returning();

  if (!updated) throw AppError.notFound("Company not found");
  return updated;
}

// ─── Members ──────────────────────────────────────────────────────────────────

export async function listMembers(companyId: string) {
  return db
    .select({
      id: companyUsers.id,
      userId: companyUsers.userId,
      role: companyUsers.role,
      isActive: companyUsers.isActive,
      joinedAt: companyUsers.joinedAt,
      name: users.name,
      email: users.email,
      image: users.image,
    })
    .from(companyUsers)
    .innerJoin(users, eq(users.id, companyUsers.userId))
    .where(eq(companyUsers.companyId, companyId))
    .orderBy(asc(users.name));
}

export async function updateMember(
  companyId: string,
  memberId: string,
  data: UpdateMemberInput
) {
  const [target] = await db
    .select()
    .from(companyUsers)
    .where(
      and(eq(companyUsers.id, memberId), eq(companyUsers.companyId, companyId))
    )
    .limit(1);

  if (!target) throw AppError.notFound("Member not found");

  // Prevent demoting or deactivating the last active owner
  if (
    target.role === "owner" &&
    ((data.role && data.role !== "owner") || data.isActive === false)
  ) {
    const owners = await db
      .select({ id: companyUsers.id })
      .from(companyUsers)
      .where(
        and(
          eq(companyUsers.companyId, companyId),
          eq(companyUsers.role, "owner"),
          eq(companyUsers.isActive, true)
        )
      );

    if (owners.length <= 1) {
      throw AppError.badRequest("Company must have at least one active owner");
    }
  }

  const [updated] = await db
    .update(companyUsers)
    .set({ ...data, updatedAt: new Date() })
    .where(
      and(eq(companyUsers.id, memberId), eq(companyUsers.companyId, companyId))
    )
    .returning();

  return updated;
}

// ─── Invitations ──────────────────────────────────────────────────────────────

export async function listInvitations(companyId: string) {
  return db
    .select()
    .from(companyInvitations)
    .where(eq(companyInvitations.companyId, companyId))
    .orderBy(desc(companyInvitations.createdAt));
}

export async function createInvitation(
  companyId: string,
  invitedBy: string,
  data: CreateInvitationInput
) {
  // Check if user is already an active member
  const [existingMember] = await db
    .select({ id: companyUsers.id })
    .from(companyUsers)
    .innerJoin(users, eq(users.id, companyUsers.userId))
    .where(
      and(
        eq(companyUsers.companyId, companyId),
        eq(users.email, data.email),
        eq(companyUsers.isActive, true)
      )
    )
    .limit(1);

  if (existingMember) {
    throw AppError.conflict("User is already a member of this company");
  }

  const token = crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "");
  const expiresAt = new Date(
    Date.now() + data.expiresInDays * 24 * 60 * 60 * 1000
  );

  const [created] = await db
    .insert(companyInvitations)
    .values({
      id: crypto.randomUUID(),
      companyId,
      email: data.email,
      role: data.role,
      token,
      status: "pending",
      invitedBy,
      expiresAt,
    })
    .returning();

  return created;
}

export async function revokeInvitation(companyId: string, invitationId: string) {
  const [updated] = await db
    .update(companyInvitations)
    .set({ status: "revoked", updatedAt: new Date() })
    .where(
      and(
        eq(companyInvitations.id, invitationId),
        eq(companyInvitations.companyId, companyId),
        eq(companyInvitations.status, "pending")
      )
    )
    .returning();

  if (!updated) throw AppError.notFound("Pending invitation not found");
  return updated;
}

export async function acceptInvitation(
  token: string,
  user: { id: string; email: string }
) {
  const [invite] = await db
    .select()
    .from(companyInvitations)
    .where(eq(companyInvitations.token, token))
    .limit(1);

  if (!invite) throw AppError.notFound("Invalid invitation token");
  if (invite.status !== "pending") {
    throw AppError.badRequest(`Invitation is ${invite.status}`);
  }
  if (invite.expiresAt < new Date()) {
    await db
      .update(companyInvitations)
      .set({ status: "expired", updatedAt: new Date() })
      .where(eq(companyInvitations.id, invite.id));
    throw AppError.badRequest("Invitation has expired");
  }
  if (invite.email.toLowerCase() !== user.email.toLowerCase()) {
    throw AppError.forbidden("This invitation was sent to a different email");
  }

  return db.transaction(async (tx) => {
    const [member] = await tx
      .insert(companyUsers)
      .values({
        id: crypto.randomUUID(),
        companyId: invite.companyId,
        userId: user.id,
        role: invite.role,
        isActive: true,
        invitedBy: invite.invitedBy,
      })
      .onConflictDoUpdate({
        target: [companyUsers.companyId, companyUsers.userId],
        set: {
          role: invite.role,
          isActive: true,
          updatedAt: new Date(),
        },
      })
      .returning();

    await tx
      .update(companyInvitations)
      .set({
        status: "accepted",
        acceptedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(companyInvitations.id, invite.id));

    return member;
  });
}

export async function getCompanyDetails(companyId: string) {
  const company = await getCompanyById(companyId);
  const [members, subRows] = await Promise.all([
    listMembers(companyId),
    db
      .select({
        id: subscriptions.id,
        planId: subscriptions.planId,
        planName: plans.name,
        status: subscriptions.status,
        monthlyPrice: plans.monthlyPrice,
        yearlyPrice: plans.yearlyPrice,
        currentPeriodStart: subscriptions.currentPeriodStart,
        currentPeriodEnd: subscriptions.currentPeriodEnd,
      })
      .from(subscriptions)
      .innerJoin(plans, eq(plans.id, subscriptions.planId))
      .where(eq(subscriptions.companyId, companyId))
      .orderBy(desc(subscriptions.updatedAt))
      .limit(1),
  ]);

  return {
    company,
    members,
    subscription: subRows[0] ?? null,
  };
}

export async function createCompanyUser(
  companyId: string,
  actorUserId: string,
  data: CreateCompanyUserInput
) {
  await getCompanyById(companyId);

  const member = await db.transaction(async (tx) => {
    const [existingUser] = await tx
      .select()
      .from(users)
      .where(eq(users.email, data.email))
      .limit(1);

    let userId: string;

    if (existingUser) {
      const [existingMember] = await tx
        .select({ id: companyUsers.id })
        .from(companyUsers)
        .where(
          and(
            eq(companyUsers.companyId, companyId),
            eq(companyUsers.userId, existingUser.id)
          )
        )
        .limit(1);

      if (existingMember) {
        throw AppError.conflict("User is already a member of this company");
      }
      userId = existingUser.id;
    } else {
      userId = crypto.randomUUID();
      const hashedPassword = await hashPassword(data.password);

      await tx.insert(users).values({
        id: userId,
        name: data.name,
        email: data.email,
        emailVerified: true,
      });

      await tx.insert(accounts).values({
        id: crypto.randomUUID(),
        accountId: userId,
        providerId: "credential",
        userId,
        password: hashedPassword,
      });
    }

    const [created] = await tx
      .insert(companyUsers)
      .values({
        id: crypto.randomUUID(),
        companyId,
        userId,
        role: data.role,
        isActive: true,
        invitedBy: actorUserId,
      })
      .returning();

    return {
      ...created,
      name: existingUser?.name ?? data.name,
      email: data.email,
      image: existingUser?.image ?? null,
    };
  });

  await recordAuditLog({
    companyId,
    userId: actorUserId,
    action: "create",
    tableName: "company_users",
    recordId: member.id,
    newValues: { email: data.email, role: data.role },
  });

  return member;
}
