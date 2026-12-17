import { NextResponse } from "next/server";
import { route } from "@/server/http";
import { exportUserData } from "@/server/services/account.service";

export const GET = route({ auth: true }, async ({ user }) => {
  const data = await exportUserData(user!.id);
  return new NextResponse(JSON.stringify(data, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": 'attachment; filename="lumora-account-export.json"',
    },
  });
});
