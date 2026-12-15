"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireStoreOwner } from "@/lib/store";

/** The dashboard setup notice's "Clear notice" button. Owner only, since it hides it for the whole store. */
export async function clearSetupNotice() {
  const store = await requireStoreOwner();
  await prisma.store.update({ where: { id: store.id }, data: { setupNoticeDismissedAt: new Date() } });
  revalidatePath("/dashboard");
}
