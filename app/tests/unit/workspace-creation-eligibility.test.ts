import { describe, expect, it } from "vitest";

import { isWorkspaceCreationAccount } from "@/lib/workspace-creation-eligibility";

describe("workspace creation account eligibility", () => {
  it("does not allow an email whose verification status is unavailable", () => {
    expect(isWorkspaceCreationAccount({
      primaryEmailAddress: {
        emailAddress: "drezivoshop@gmail.com",
        verification: { status: null },
      },
    })).toBe(false);
  });
});
