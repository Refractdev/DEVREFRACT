import { describe, expect, it } from "vitest";
import { createMemoryAnalysisStore } from "./memoryStore.js";

describe("installation ownership", () => {
  it("lets the first user claim; second user is denied", async () => {
    const store = createMemoryAnalysisStore();
    const first = await store.claimInstallation("user_a", 42, {
      accountLogin: "acme",
      email: "a@example.com",
    });
    expect(first.status).toBe("claimed");

    const again = await store.claimInstallation("user_a", 42);
    expect(again.status).toBe("already_owned");

    const other = await store.claimInstallation("user_b", 42, {
      email: "b@example.com",
    });
    expect(other.status).toBe("unavailable");

    expect(await store.userOwnsGithubInstallation("user_a", 42)).toBe(true);
    expect(await store.userOwnsGithubInstallation("user_b", 42)).toBe(false);

    const repo = await store.ensureRepository({
      installationId: first.installationId,
      githubRepoId: 7,
      ownerLogin: "acme",
      repoName: "app",
    });
    expect(await store.userOwnsRepository("user_a", repo.repositoryId)).toBe(
      true,
    );
    expect(await store.userOwnsRepository("user_b", repo.repositoryId)).toBe(
      false,
    );

    const listed = await store.listRepositoriesForOwner("user_a");
    expect(listed).toHaveLength(1);
    expect(await store.listRepositoriesForOwner("user_b")).toEqual([]);
  });

  it("lets a second user join as member with a valid invite", async () => {
    const store = createMemoryAnalysisStore();
    await store.claimInstallation("user_a", 42, {
      accountLogin: "acme",
      email: "a@example.com",
    });
    await store.upsertUserProfile("user_a", {
      email: "a@example.com",
      displayName: "Ada",
    });

    const invited = await store.inviteMember({
      actorUserId: "user_a",
      githubInstallationId: 42,
      email: "b@example.com",
    });
    expect(invited.status).toBe("created");
    if (invited.status !== "created" && invited.status !== "rotated") {
      throw new Error("expected invite token");
    }

    const accepted = await store.acceptInvite({
      userId: "user_b",
      email: "b@example.com",
      token: invited.token,
    });
    expect(accepted.status).toBe("accepted");
    expect(await store.userOwnsGithubInstallation("user_b", 42)).toBe(true);
    expect(await store.getGithubInstallationRole("user_b", 42)).toBe("member");
    expect(await store.getGithubInstallationRole("user_a", 42)).toBe("owner");

    const repos = await store.listRepositoriesForOwner("user_b", 42);
    expect(repos).toEqual([]);
  });

  it("refuses claim without invite even when email is present", async () => {
    const store = createMemoryAnalysisStore();
    await store.claimInstallation("user_a", 42, { email: "a@example.com" });
    const other = await store.claimInstallation("user_b", 42, {
      email: "b@example.com",
    });
    expect(other.status).toBe("unavailable");
  });

  it("joins via claim when a pending invite matches the email", async () => {
    const store = createMemoryAnalysisStore();
    await store.claimInstallation("user_a", 42, { email: "a@example.com" });
    const invited = await store.inviteMember({
      actorUserId: "user_a",
      githubInstallationId: 42,
      email: "join@example.com",
    });
    expect(invited.status).toBe("created");
    const claimed = await store.claimInstallation("user_c", 42, {
      email: "join@example.com",
    });
    expect(claimed.status).toBe("claimed");
    expect(await store.getGithubInstallationRole("user_c", 42)).toBe("member");
  });

  it("blocks a Member from claiming a second org, even without an invite", async () => {
    const store = createMemoryAnalysisStore();
    await store.claimInstallation("user_a", 42, {
      accountLogin: "acme",
      email: "a@example.com",
    });
    const invited = await store.inviteMember({
      actorUserId: "user_a",
      githubInstallationId: 42,
      email: "b@example.com",
    });
    expect(invited.status).toBe("created");
    if (invited.status !== "created") throw new Error("expected token");
    await store.acceptInvite({
      userId: "user_b",
      email: "b@example.com",
      token: invited.token,
    });

    const second = await store.claimInstallation("user_b", 43, {
      accountLogin: "personal",
      email: "b@example.com",
    });
    expect(second.status).toBe("member_blocked");
    expect(await store.userOwnsGithubInstallation("user_b", 43)).toBe(false);
  });

  it("still lets an Owner claim a second org", async () => {
    const store = createMemoryAnalysisStore();
    await store.claimInstallation("user_a", 42, {
      accountLogin: "acme",
      email: "a@example.com",
    });
    const second = await store.claimInstallation("user_a", 43, {
      accountLogin: "personal",
      email: "a@example.com",
    });
    expect(second.status).toBe("claimed");
    expect(await store.userOwnsGithubInstallation("user_a", 43)).toBe(true);
  });

  it("does not remove or demote the last Owner", async () => {
    const store = createMemoryAnalysisStore();
    await store.claimInstallation("user_a", 42, { email: "a@example.com" });
    expect(
      await store.removeMember({
        actorUserId: "user_a",
        githubInstallationId: 42,
        userId: "user_a",
      }),
    ).toBe("last_owner");
    expect(
      await store.setMemberRole({
        actorUserId: "user_a",
        githubInstallationId: 42,
        userId: "user_a",
        role: "member",
      }),
    ).toBe("last_owner");
  });

  it("rejects accept when the signed-in email does not match the invite", async () => {
    const store = createMemoryAnalysisStore();
    await store.claimInstallation("user_a", 42, { email: "a@example.com" });
    const invited = await store.inviteMember({
      actorUserId: "user_a",
      githubInstallationId: 42,
      email: "b@example.com",
    });
    expect(invited.status).toBe("created");
    if (invited.status !== "created") throw new Error("expected token");
    const mismatch = await store.acceptInvite({
      userId: "user_c",
      email: "c@example.com",
      token: invited.token,
    });
    expect(mismatch.status).toBe("email_mismatch");
    expect(await store.userOwnsGithubInstallation("user_c", 42)).toBe(false);
  });
});
