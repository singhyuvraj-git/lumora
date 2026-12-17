import { NextResponse } from "next/server";
import { route } from "@/server/http";
import {
  deleteMaterialForOwner,
  getMaterialForOwner,
} from "@/server/services/material.service";

export const GET = route<undefined, undefined, { id: string }>(
  { auth: true },
  async ({ user, params }) => {
    const material = await getMaterialForOwner(user!.id, params.id);
    return NextResponse.json({ material });
  }
);

export const DELETE = route<undefined, undefined, { id: string }>(
  { auth: true },
  async ({ user, params }) => {
    await deleteMaterialForOwner(user!.id, params.id);
    return NextResponse.json({ ok: true });
  }
);
