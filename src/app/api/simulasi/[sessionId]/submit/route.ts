import { NextResponse, type NextRequest } from "next/server";
import { finalizeSimulationSession } from "@/lib/simulation/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  const { sessionId } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { session, error } = await finalizeSimulationSession(
    supabase,
    sessionId,
    user.id
  );

  if (error || !session) {
    return NextResponse.json(
      { error: error ?? "Gagal menyelesaikan ujian." },
      { status: error === "Sesi simulasi tidak ditemukan." ? 404 : 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    redirectUrl: `/simulasi/${session.id}/hasil`,
  });
}
