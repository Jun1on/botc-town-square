import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { createRoom } from "@/lib/api";
import { saveHost } from "@/lib/session";

export default function HostIndexPage() {
  const navigate = useNavigate();
  useEffect(() => {
    void createRoom().then((room) => {
      saveHost({ code: room.code, hostToken: room.hostToken });
      navigate(`/host/${room.code}`, { replace: true });
    });
  }, [navigate]);
  return <main className="page-shell grid min-h-dvh place-items-center">Opening a Town Square…</main>;
}
