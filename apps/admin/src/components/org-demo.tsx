"use client";

import { useState } from "react";
import { trpc } from "@/trpc/client";

export function OrgDemo() {
  const hello = trpc.hello.useQuery();
  const orgs = trpc.organizations.list.useQuery();
  const createOrg = trpc.organizations.create.useMutation({
    onSuccess: () => orgs.refetch(),
  });

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");

  return (
    <>
      <section className="mt-10">
        <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
          tRPC hello
        </h2>
        <p className="mt-2">
          {hello.isLoading && "Loading…"}
          {hello.error && `Error: ${hello.error.message}`}
          {hello.data && hello.data.message}
        </p>
      </section>

      <section className="mt-10">
        <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
          Organizations
        </h2>

        <form
          className="mt-4 flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            createOrg.mutate({ name, slug });
            setName("");
            setSlug("");
          }}
        >
          <input
            className="border border-input bg-background px-3 py-2"
            placeholder="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <input
            className="border border-input bg-background px-3 py-2"
            placeholder="slug-example"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            required
          />
          <button
            type="submit"
            className="bg-primary px-3 py-2 text-primary-foreground disabled:opacity-50"
            disabled={createOrg.isPending}
          >
            {createOrg.isPending ? "Creating…" : "Create organization"}
          </button>
          {createOrg.error && (
            <p className="text-sm text-destructive">{createOrg.error.message}</p>
          )}
        </form>

        <ul className="mt-6 space-y-2">
          {orgs.isLoading && <li>Loading…</li>}
          {orgs.error && <li>Error: {orgs.error.message}</li>}
          {orgs.data?.map((org) => (
            <li key={org.id} className="border-b border-border py-2">
              <span className="font-medium">{org.name}</span>{" "}
              <span className="text-muted-foreground">/{org.slug}</span>
            </li>
          ))}
          {orgs.data?.length === 0 && (
            <li className="text-muted-foreground">No organizations yet</li>
          )}
        </ul>
      </section>
    </>
  );
}
