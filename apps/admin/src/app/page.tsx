"use client";

import { useState } from "react";
import { trpc } from "@/trpc/client";

export default function HomePage() {
  const hello = trpc.hello.useQuery({ name: "AnyMatch" });
  const orgs = trpc.organizations.list.useQuery();
  const createOrg = trpc.organizations.create.useMutation({
    onSuccess: () => orgs.refetch(),
  });

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");

  return (
    <main className="mx-auto max-w-xl px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">AnyMatch</h1>
      <p className="mt-2 text-zinc-600">Minimal admin ↔ API boilerplate</p>

      <section className="mt-10">
        <h2 className="text-sm font-medium uppercase tracking-wide text-zinc-500">
          tRPC hello
        </h2>
        <p className="mt-2">
          {hello.isLoading && "Loading…"}
          {hello.error && `Error: ${hello.error.message}`}
          {hello.data && hello.data.message}
        </p>
      </section>

      <section className="mt-10">
        <h2 className="text-sm font-medium uppercase tracking-wide text-zinc-500">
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
            className="border border-zinc-300 px-3 py-2"
            placeholder="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <input
            className="border border-zinc-300 px-3 py-2"
            placeholder="slug-example"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            required
          />
          <button
            type="submit"
            className="bg-zinc-900 px-3 py-2 text-white disabled:opacity-50"
            disabled={createOrg.isPending}
          >
            {createOrg.isPending ? "Creating…" : "Create organization"}
          </button>
          {createOrg.error && (
            <p className="text-sm text-red-600">{createOrg.error.message}</p>
          )}
        </form>

        <ul className="mt-6 space-y-2">
          {orgs.isLoading && <li>Loading…</li>}
          {orgs.error && <li>Error: {orgs.error.message}</li>}
          {orgs.data?.map((org) => (
            <li key={org.id} className="border-b border-zinc-200 py-2">
              <span className="font-medium">{org.name}</span>{" "}
              <span className="text-zinc-500">/{org.slug}</span>
            </li>
          ))}
          {orgs.data?.length === 0 && (
            <li className="text-zinc-500">No organizations yet</li>
          )}
        </ul>
      </section>
    </main>
  );
}
