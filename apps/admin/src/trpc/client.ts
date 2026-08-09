"use client";

import { createTRPCReact } from "@trpc/react-query";
import type { AppRouter } from "@anymatch/api/router";

export const trpc = createTRPCReact<AppRouter>();
