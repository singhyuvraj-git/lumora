import { NextResponse } from "next/server";
import { route } from "@/server/http";
import {
  deleteDocumentForOwner,
  getDocumentForOwner,
} from "@/server/services/document.service";

export const GET = route<undefined, undefined, { id: string }>(
  { auth: true },
  async ({ user, params }) => {
    const document = await getDocumentForOwner(user!.id, params.id);
    return NextResponse.json({ document });
  }
);

export const DELETE = route<undefined, undefined, { id: string }>(
  { auth: true },
  async ({ user, params }) => {
    await deleteDocumentForOwner(user!.id, params.id);
    return NextResponse.json({ ok: true });
  }
);
