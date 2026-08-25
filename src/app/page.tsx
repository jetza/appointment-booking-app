import { redirect } from "next/navigation";
import { getSession } from "@/lib/api-utils";

export default async function Home() {
  const session = await getSession();
  redirect(session ? "/appointments" : "/login");
}
